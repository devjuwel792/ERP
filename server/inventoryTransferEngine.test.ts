import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyTransferReceive,
  buildDirectTransferOut,
  buildIssueFromRequest,
  buildTransferReturn,
  normalizeRequestItems,
  resolveTransferReturnDecision,
  TransferValidationError,
  type TransferRequestRecord,
} from './inventoryTransferEngine.js';

function makeApprovedRequest(): TransferRequestRecord {
  const items = normalizeRequestItems([
    {
      id: 'req-it-1',
      productId: 'prod-1',
      itemCode: 'PRD-001',
      itemCategory: 'IT Equipment',
      itemName: 'Dell Latitude 5520 Core i7',
      uom: 'PCS',
      stock: 48,
      requestQty: 10,
    },
    {
      id: 'req-it-2',
      productId: 'prod-2',
      itemCode: 'PRD-002',
      itemCategory: 'Office Furniture',
      itemName: 'High-back Ergonomic Mesh Chair',
      uom: 'PCS',
      stock: 12,
      requestQty: 4,
    },
  ]);

  return {
    id: 'itr-100',
    reqDate: '2026-12-16',
    exptDate: '2026-12-18',
    reqCode: 'ITR-M26100100',
    salesOrderNo: 'SO-2026-001',
    reqOfficeId: 'br-1',
    reqOffice: 'Dhaka Corporate HQ',
    reqWarehouseId: 'wh-1',
    reqWarehouse: 'Central Dhaka Main Warehouse',
    toOfficeId: 'br-2',
    toOffice: 'Chattogram Hub',
    toWarehouseId: 'wh-2',
    toWarehouse: 'Chattogram Port Bonded Warehouse',
    requestBy: 'Tariqul Islam',
    requestTo: 'Chattogram Port Bonded Warehouse',
    reqQty: 14,
    outQty: 0,
    inQty: 0,
    remainingQty: 14,
    status: 'Approved',
    actionBy: 'Tariqul Islam',
    items,
    createdAt: '2026-12-16T00:00:00Z',
  };
}

describe('inventoryTransferEngine', () => {
  it('issues partial and full quantities from an approved request and deducts from source warehouse', () => {
    const req = makeApprovedRequest();

    // Partial issue of 6 of 10 Dell, 4 of 4 Chairs -> total 10 issued, 4 remaining
    const partial = buildIssueFromRequest({
      request: req,
      transferId: 'tr-1',
      transferCode: 'ITO-M26100001',
      transferDate: '2026-12-16',
      issuedBy: 'Admin',
      itemIssues: [
        { itemId: 'req-it-1', issueQty: 6 },
        { itemId: 'req-it-2', issueQty: 4 },
      ],
    });

    assert.equal(partial.updatedRequest.outQty, 10);
    assert.equal(partial.updatedRequest.remainingQty, 4);
    assert.equal(partial.updatedRequest.status, 'Partially Issued');
    assert.equal(partial.transferRecord.inTransitQty, 10);
    assert.equal(partial.transferRecord.receivedQty, 0);
    assert.deepEqual(partial.stockAdjustments, [
      { productId: 'prod-1', warehouseId: 'wh-1', deltaQty: -6 },
      { productId: 'prod-2', warehouseId: 'wh-1', deltaQty: -4 },
    ]);

    // Second issue completes remaining 4 Dell
    const finalIssue = buildIssueFromRequest({
      request: partial.updatedRequest,
      transferId: 'tr-2',
      transferCode: 'ITO-M26100002',
      transferDate: '2026-12-16',
      issuedBy: 'Admin',
    });

    assert.equal(finalIssue.updatedRequest.outQty, 14);
    assert.equal(finalIssue.updatedRequest.remainingQty, 0);
    assert.equal(finalIssue.updatedRequest.status, 'Complete');
    assert.equal(finalIssue.transferRecord.transferredQty, 4);
  });

  it('prevents issuing an unapproved or same-warehouse transfer', () => {
    const req = { ...makeApprovedRequest(), status: 'In Progress' as const };
    assert.throws(
      () =>
        buildIssueFromRequest({
          request: req,
          transferId: 'tr-x',
          transferCode: 'ITO-X',
          transferDate: '2026-12-16',
          issuedBy: 'Admin',
        }),
      TransferValidationError
    );

    assert.throws(
      () =>
        buildDirectTransferOut({
          transferId: 'tr-d',
          transferCode: 'ITO-D',
          transferDate: '2026-12-16',
          fromOffice: 'HQ',
          fromWarehouseId: 'wh-1',
          fromWarehouse: 'WH1',
          toOffice: 'HQ',
          toWarehouseId: 'wh-1',
          toWarehouse: 'WH1',
          requestBy: 'Admin',
          requestTo: 'WH1',
          items: [{ productId: 'prod-1', itemCode: 'PRD-1', itemName: 'Item', quantity: 2 }],
        }),
      TransferValidationError
    );
  });

  it('receives partial quantities and Receive ALL, incrementing destination warehouse stock', () => {
    const direct = buildDirectTransferOut({
      transferId: 'tr-d1',
      transferCode: 'ITO-M26100010',
      transferDate: '2026-12-16',
      fromOffice: 'Dhaka HQ',
      fromWarehouseId: 'wh-1',
      fromWarehouse: 'Central Dhaka Main Warehouse',
      toOffice: 'Chattogram Hub',
      toWarehouseId: 'wh-2',
      toWarehouse: 'Chattogram Port Bonded Warehouse',
      requestBy: 'Tariqul',
      requestTo: 'Mahmudul',
      items: [
        { productId: 'prod-1', itemCode: 'PRD-001', itemName: 'Dell Laptop', quantity: 5 },
        { productId: 'prod-2', itemCode: 'PRD-002', itemName: 'Ergo Chair', quantity: 3 },
      ],
    });

    // Partial receive: 2 laptops, 0 chairs
    const step1 = applyTransferReceive({
      transfer: direct.transferRecord,
      receiveAll: false,
      receiveDate: '2026-12-16',
      receiverName: 'Mahmudul',
      itemReceives: [{ productId: 'prod-1', receiveQty: 2, remarks: 'Box 1 intact' }],
    });

    assert.equal(step1.updatedTransfer.receivedQty, 2);
    assert.equal(step1.updatedTransfer.inTransitQty, 6);
    assert.equal(step1.updatedTransfer.status, 'Partially Received');
    assert.deepEqual(step1.stockAdjustments, [
      { productId: 'prod-1', warehouseId: 'wh-2', deltaQty: 2 },
    ]);

    // Over-receive should fail
    assert.throws(
      () =>
        applyTransferReceive({
          transfer: step1.updatedTransfer,
          receiveAll: false,
          receiveDate: '2026-12-16',
          receiverName: 'Mahmudul',
          itemReceives: [{ productId: 'prod-1', receiveQty: 10 }],
        }),
      TransferValidationError
    );

    // Receive ALL remaining (3 laptops + 3 chairs)
    const step2 = applyTransferReceive({
      transfer: step1.updatedTransfer,
      receiveAll: true,
      receiveDate: '2026-12-17',
      receiverName: 'Mahmudul',
    });

    assert.equal(step2.updatedTransfer.receivedQty, 8);
    assert.equal(step2.updatedTransfer.inTransitQty, 0);
    assert.equal(step2.updatedTransfer.status, 'Received');
    assert.deepEqual(step2.stockAdjustments, [
      { productId: 'prod-1', warehouseId: 'wh-2', deltaQty: 3 },
      { productId: 'prod-2', warehouseId: 'wh-2', deltaQty: 3 },
    ]);
  });

  it('creates transfer return from in-transit stock, approves to restore stock, or rejects back to in-transit', () => {
    const direct = buildDirectTransferOut({
      transferId: 'tr-r1',
      transferCode: 'ITO-M26100020',
      transferDate: '2026-12-16',
      fromOffice: 'Dhaka HQ',
      fromWarehouseId: 'wh-1',
      fromWarehouse: 'Central Dhaka',
      toOffice: 'Chattogram Hub',
      toWarehouseId: 'wh-2',
      toWarehouse: 'Chattogram Hub',
      requestBy: 'Admin',
      requestTo: 'Receiver',
      items: [{ productId: 'prod-1', itemCode: 'PRD-001', itemName: 'Dell Laptop', quantity: 5 }],
    });

    const retCreated = buildTransferReturn({
      transfer: direct.transferRecord,
      returnId: 'ret-1',
      returnCode: 'TR-M26100001',
      returnDate: '2026-12-16',
      reason: 'Wrong model dispatched',
      createdBy: 'Mahmudul',
      itemReturns: [{ productId: 'prod-1', returnQty: 2 }],
    });

    assert.equal(retCreated.updatedTransfer.inTransitQty, 3);
    assert.equal(retCreated.updatedTransfer.returnQty, 2);
    assert.equal(retCreated.returnRecord.status, 'Pending');

    // Approve restores stock to wh-1
    const approved = resolveTransferReturnDecision({
      returnRecord: retCreated.returnRecord,
      transfer: retCreated.updatedTransfer,
      decision: 'Approve',
      actionBy: 'Tariqul',
    });
    assert.equal(approved.updatedReturn.status, 'Approved');
    assert.deepEqual(approved.stockAdjustments, [
      { productId: 'prod-1', warehouseId: 'wh-1', deltaQty: 2 },
    ]);

    // Rejecting another pending return restores in-transit qty cleanly
    const rejected = resolveTransferReturnDecision({
      returnRecord: retCreated.returnRecord,
      transfer: retCreated.updatedTransfer,
      decision: 'Reject',
      actionBy: 'Tariqul',
    });
    assert.equal(rejected.updatedReturn.status, 'Rejected');
    assert.equal(rejected.updatedTransfer?.inTransitQty, 5);
    assert.equal(rejected.updatedTransfer?.returnQty, 0);
  });
});
