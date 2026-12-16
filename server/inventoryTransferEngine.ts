export type TransferRequestStatus =
  | 'In Progress'
  | 'Approved'
  | 'Partially Issued'
  | 'Complete'
  | 'Rejected';

export type TransferReturnStatus = 'Pending' | 'Approved' | 'Rejected';

export interface TransferRequestItem {
  id: string;
  productId: string;
  itemCode: string;
  itemCategory: string;
  itemName: string;
  altUom: string;
  altQty: number;
  uom: string;
  stock: number;
  requestQty: number;
  outQty: number;
  inQty: number;
  remainingQty: number;
  remarks?: string;
}

export interface TransferRequestRecord {
  id: string;
  reqDate: string;
  exptDate: string;
  reqCode: string;
  salesOrderNo: string;
  reqOfficeId?: string;
  reqOffice: string;
  reqWarehouseId?: string;
  reqWarehouse: string;
  toOfficeId?: string;
  toOffice: string;
  toWarehouseId?: string;
  toWarehouse: string;
  requestBy: string;
  requestTo: string;
  reqQty: number;
  outQty: number;
  inQty: number;
  remainingQty: number;
  status: TransferRequestStatus;
  actionBy: string;
  narration?: string;
  remarks?: string;
  items: TransferRequestItem[];
  createdAt: string;
}

export interface TransferItemRecord {
  id: string;
  productId: string;
  itemCode: string;
  itemCategory: string;
  itemName: string;
  altUom: string;
  altTransferredQty: number;
  altRequestQty: number;
  uom: string;
  stock: number;
  requestQty: number;
  transferredQty: number;
  inTransitQty: number;
  receivedQty: number;
  returnQty: number;
  remarks?: string;
}

export interface TransferRecord {
  id: string;
  transferCode: string;
  reqCode: string;
  transferRequestId?: string;
  transferDate: string;
  receiveDate?: string;
  reqOfficeId?: string;
  fromOffice: string;
  fromWarehouseId: string;
  fromWarehouse: string;
  toOfficeId?: string;
  toOffice: string;
  toWarehouseId: string;
  toWarehouse: string;
  requestBy: string;
  requestTo: string;
  receiverName?: string;
  loadingTime?: string;
  narration?: string;
  itemType: string;
  isDirect: boolean;
  totalQty: number;
  transferredQty: number;
  receivedQty: number;
  returnQty: number;
  inTransitQty: number;
  status: string;
  items: TransferItemRecord[];
  createdAt: string;
}

export interface TransferReturnItem {
  id: string;
  transferItemId: string;
  productId: string;
  itemCode: string;
  itemCategory: string;
  itemName: string;
  uom: string;
  returnQty: number;
  remarks?: string;
}

export interface TransferReturnRecord {
  id: string;
  returnCode: string;
  transferId: string;
  transferCode: string;
  reqCode: string;
  returnDate: string;
  fromOffice: string;
  fromWarehouseId: string;
  fromWarehouse: string;
  toOffice: string;
  toWarehouseId: string;
  toWarehouse: string;
  returnQty: number;
  reason: string;
  status: TransferReturnStatus;
  actionBy: string;
  items: TransferReturnItem[];
  createdAt: string;
}

export interface StockAdjustmentDelta {
  productId: string;
  warehouseId: string;
  deltaQty: number;
}

export class TransferValidationError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'TransferValidationError';
    this.statusCode = statusCode;
  }
}

export function roundQty(n: number): number {
  return Math.round((Number(n) || 0) * 100) / 100;
}

export function generateTransferRequestCode(seq: number): string {
  return `ITR-M2610${String(Math.max(1, seq)).padStart(4, '0')}`;
}

export function generateTransferOutCode(seq: number): string {
  return `ITO-M2610${String(Math.max(1, seq)).padStart(4, '0')}`;
}

export function generateTransferReturnCode(seq: number): string {
  return `TR-M2610${String(Math.max(1, seq)).padStart(4, '0')}`;
}

export function validateTransferEndpoints(
  fromWarehouseId: string | undefined,
  toWarehouseId: string | undefined,
  fromWarehouseName?: string,
  toWarehouseName?: string
): void {
  if (fromWarehouseId && toWarehouseId && fromWarehouseId === toWarehouseId) {
    throw new TransferValidationError('Source and destination warehouses cannot be the same.');
  }
  if (
    !fromWarehouseId &&
    !toWarehouseId &&
    fromWarehouseName &&
    toWarehouseName &&
    fromWarehouseName.trim().toLowerCase() === toWarehouseName.trim().toLowerCase()
  ) {
    throw new TransferValidationError('Source and destination warehouses cannot be the same.');
  }
}

export function normalizeRequestItems(rawItems: any[]): TransferRequestItem[] {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new TransferValidationError('At least one product item is required.');
  }
  return rawItems.map((it, idx) => {
    const requestQty = roundQty(Number(it.requestQty ?? it.quantity ?? 0));
    if (requestQty <= 0) {
      throw new TransferValidationError(`Item #${idx + 1} (${it.itemName || 'Product'}) must have quantity greater than 0.`);
    }
    const outQty = roundQty(Number(it.outQty || 0));
    const inQty = roundQty(Number(it.inQty || 0));
    return {
      id: String(it.id || `req-item-${idx + 1}`),
      productId: String(it.productId || ''),
      itemCode: String(it.itemCode || it.sku || `ITM-${idx + 1}`),
      itemCategory: String(it.itemCategory || it.categoryName || 'Inventory Item'),
      itemName: String(it.itemName || it.productName || 'ERP Product'),
      altUom: String(it.altUom || 'N/A'),
      altQty: roundQty(Number(it.altQty || 0)),
      uom: String(it.uom || it.unitSymbol || 'PCS'),
      stock: roundQty(Number(it.stock || 0)),
      requestQty,
      outQty,
      inQty,
      remainingQty: Math.max(0, roundQty(requestQty - outQty)),
      remarks: String(it.remarks || ''),
    };
  });
}

export function buildIssueFromRequest(params: {
  request: TransferRequestRecord;
  transferId: string;
  transferCode: string;
  transferDate: string;
  issuedBy: string;
  narration?: string;
  loadingTime?: string;
  itemIssues?: Array<{ itemId?: string; productId?: string; issueQty: number; remarks?: string }>;
}): {
  updatedRequest: TransferRequestRecord;
  transferRecord: TransferRecord;
  stockAdjustments: StockAdjustmentDelta[];
} {
  const { request, transferId, transferCode, transferDate, issuedBy, narration, loadingTime, itemIssues } = params;

  if (request.status === 'Rejected') {
    throw new TransferValidationError('Cannot issue a rejected transfer request.');
  }
  if (request.status === 'In Progress') {
    throw new TransferValidationError('Transfer request must be approved before issuing stock.');
  }
  if (request.remainingQty <= 0 || request.status === 'Complete') {
    throw new TransferValidationError('All requested quantities have already been issued.');
  }

  validateTransferEndpoints(
    request.reqWarehouseId,
    request.toWarehouseId,
    request.reqWarehouse,
    request.toWarehouse
  );

  const issueMap = new Map<string, { issueQty: number; remarks?: string }>();
  if (Array.isArray(itemIssues) && itemIssues.length > 0) {
    for (const row of itemIssues) {
      const key = row.itemId || row.productId || '';
      if (key) issueMap.set(key, { issueQty: roundQty(row.issueQty), remarks: row.remarks });
    }
  }

  const nextReqItems: TransferRequestItem[] = [];
  const transferItems: TransferItemRecord[] = [];
  const stockAdjustments: StockAdjustmentDelta[] = [];

  for (let i = 0; i < request.items.length; i++) {
    const reqItem = request.items[i];
    const reqRem = Math.max(0, roundQty(reqItem.requestQty - (reqItem.outQty || 0)));
    const override = issueMap.get(reqItem.id) ?? issueMap.get(reqItem.productId);
    const issueQty = override ? roundQty(override.issueQty) : reqRem;

    if (issueQty < 0) {
      throw new TransferValidationError(`Issue quantity cannot be negative for ${reqItem.itemName}.`);
    }
    if (issueQty > reqRem) {
      throw new TransferValidationError(
        `Issue quantity (${issueQty}) exceeds remaining requested quantity (${reqRem}) for ${reqItem.itemName}.`
      );
    }

    const nextOut = roundQty((reqItem.outQty || 0) + issueQty);
    const nextRem = Math.max(0, roundQty(reqItem.requestQty - nextOut));

    nextReqItems.push({
      ...reqItem,
      outQty: nextOut,
      remainingQty: nextRem,
    });

    if (issueQty > 0) {
      transferItems.push({
        id: `${transferId}-it-${i + 1}`,
        productId: reqItem.productId,
        itemCode: reqItem.itemCode,
        itemCategory: reqItem.itemCategory || 'Inventory Item',
        itemName: reqItem.itemName,
        altUom: reqItem.altUom || 'N/A',
        altTransferredQty: reqItem.altQty || 0,
        altRequestQty: reqItem.altQty || 0,
        uom: reqItem.uom || 'PCS',
        stock: reqItem.stock,
        requestQty: reqItem.requestQty,
        transferredQty: issueQty,
        inTransitQty: issueQty,
        receivedQty: 0,
        returnQty: 0,
        remarks: override?.remarks ?? reqItem.remarks ?? '',
      });

      if (reqItem.productId && request.reqWarehouseId) {
        stockAdjustments.push({
          productId: reqItem.productId,
          warehouseId: request.reqWarehouseId,
          deltaQty: -issueQty,
        });
      }
    }
  }

  const issuedTotal = roundQty(transferItems.reduce((s, it) => s + it.transferredQty, 0));
  if (issuedTotal <= 0) {
    throw new TransferValidationError('Please specify at least one item with issue quantity > 0.');
  }

  const totalOut = roundQty(nextReqItems.reduce((s, it) => s + it.outQty, 0));
  const totalRem = roundQty(nextReqItems.reduce((s, it) => s + it.remainingQty, 0));

  const updatedRequest: TransferRequestRecord = {
    ...request,
    outQty: totalOut,
    remainingQty: totalRem,
    status: totalRem <= 0 ? 'Complete' : 'Partially Issued',
    actionBy: issuedBy,
    items: nextReqItems,
  };

  const transferRecord: TransferRecord = {
    id: transferId,
    transferCode,
    reqCode: request.reqCode,
    transferRequestId: request.id,
    transferDate,
    reqOfficeId: request.reqOfficeId,
    fromOffice: request.reqOffice,
    fromWarehouseId: request.reqWarehouseId || '',
    fromWarehouse: request.reqWarehouse,
    toOfficeId: request.toOfficeId,
    toOffice: request.toOffice || request.reqOffice,
    toWarehouseId: request.toWarehouseId || '',
    toWarehouse: request.toWarehouse,
    requestBy: request.requestBy || request.actionBy || issuedBy,
    requestTo: request.requestTo || request.toWarehouse,
    loadingTime: loadingTime || '',
    narration: narration || request.remarks || `Issued against ${request.reqCode}`,
    itemType: 'Inventory Item',
    isDirect: false,
    totalQty: issuedTotal,
    transferredQty: issuedTotal,
    receivedQty: 0,
    returnQty: 0,
    inTransitQty: issuedTotal,
    status: 'In Transit',
    items: transferItems,
    createdAt: new Date().toISOString(),
  };

  return { updatedRequest, transferRecord, stockAdjustments };
}

export function buildDirectTransferOut(params: {
  transferId: string;
  transferCode: string;
  transferDate: string;
  reqCode?: string;
  fromOfficeId?: string;
  fromOffice: string;
  fromWarehouseId: string;
  fromWarehouse: string;
  toOfficeId?: string;
  toOffice: string;
  toWarehouseId: string;
  toWarehouse: string;
  requestBy: string;
  requestTo: string;
  narration?: string;
  loadingTime?: string;
  items: Array<{
    productId: string;
    itemCode: string;
    itemCategory?: string;
    itemName: string;
    altUom?: string;
    uom?: string;
    stock?: number;
    quantity: number;
    remarks?: string;
  }>;
}): {
  transferRecord: TransferRecord;
  stockAdjustments: StockAdjustmentDelta[];
} {
  const {
    transferId,
    transferCode,
    transferDate,
    reqCode,
    fromOfficeId,
    fromOffice,
    fromWarehouseId,
    fromWarehouse,
    toOfficeId,
    toOffice,
    toWarehouseId,
    toWarehouse,
    requestBy,
    requestTo,
    narration,
    loadingTime,
    items,
  } = params;

  if (!fromWarehouseId || !toWarehouseId) {
    throw new TransferValidationError('Both From Warehouse and To Warehouse must be selected.');
  }
  validateTransferEndpoints(fromWarehouseId, toWarehouseId, fromWarehouse, toWarehouse);

  if (!Array.isArray(items) || items.length === 0) {
    throw new TransferValidationError('At least one product line is required for Direct Transfer Out.');
  }

  const transferItems: TransferItemRecord[] = [];
  const stockAdjustments: StockAdjustmentDelta[] = [];

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const qty = roundQty(Number(it.quantity || 0));
    if (qty <= 0) {
      throw new TransferValidationError(`Quantity must be greater than 0 for ${it.itemName || 'item'}.`);
    }
    transferItems.push({
      id: `${transferId}-it-${i + 1}`,
      productId: it.productId,
      itemCode: it.itemCode || `ITM-${i + 1}`,
      itemCategory: it.itemCategory || 'Inventory Item',
      itemName: it.itemName,
      altUom: it.altUom || 'N/A',
      altTransferredQty: 0,
      altRequestQty: 0,
      uom: it.uom || 'PCS',
      stock: roundQty(Number(it.stock || 0)),
      requestQty: qty,
      transferredQty: qty,
      inTransitQty: qty,
      receivedQty: 0,
      returnQty: 0,
      remarks: it.remarks || '',
    });

    if (it.productId) {
      stockAdjustments.push({
        productId: it.productId,
        warehouseId: fromWarehouseId,
        deltaQty: -qty,
      });
    }
  }

  const totalQty = roundQty(transferItems.reduce((s, it) => s + it.transferredQty, 0));

  const transferRecord: TransferRecord = {
    id: transferId,
    transferCode,
    reqCode: reqCode || 'N/A',
    transferDate,
    reqOfficeId: fromOfficeId,
    fromOffice,
    fromWarehouseId,
    fromWarehouse,
    toOfficeId,
    toOffice,
    toWarehouseId,
    toWarehouse,
    requestBy,
    requestTo: requestTo || toWarehouse,
    loadingTime: loadingTime || '',
    narration: narration || 'Direct Inter-Warehouse Transfer Out',
    itemType: 'Inventory Item',
    isDirect: true,
    totalQty,
    transferredQty: totalQty,
    receivedQty: 0,
    returnQty: 0,
    inTransitQty: totalQty,
    status: 'In Transit',
    items: transferItems,
    createdAt: new Date().toISOString(),
  };

  return { transferRecord, stockAdjustments };
}

export function applyTransferReceive(params: {
  transfer: TransferRecord;
  receiveAll: boolean;
  receiveDate: string;
  receiverName: string;
  itemReceives?: Array<{ itemId?: string; productId?: string; receiveQty: number; remarks?: string }>;
}): {
  updatedTransfer: TransferRecord;
  stockAdjustments: StockAdjustmentDelta[];
  newlyReceivedQty: number;
} {
  const { transfer, receiveAll, receiveDate, receiverName, itemReceives } = params;

  if (transfer.inTransitQty <= 0) {
    throw new TransferValidationError('No in-transit quantity remaining to receive for this transfer.');
  }

  const receiveMap = new Map<string, { receiveQty: number; remarks?: string }>();
  if (Array.isArray(itemReceives)) {
    for (const row of itemReceives) {
      const key = row.itemId || row.productId || '';
      if (key) receiveMap.set(key, { receiveQty: roundQty(row.receiveQty), remarks: row.remarks });
    }
  }

  const nextItems: TransferItemRecord[] = [];
  const stockAdjustments: StockAdjustmentDelta[] = [];
  let newlyReceivedQty = 0;

  for (const it of transfer.items) {
    const input = receiveMap.get(it.id) ?? receiveMap.get(it.productId);
    const recvQty = receiveAll ? it.inTransitQty : roundQty(input ? input.receiveQty : 0);

    if (recvQty < 0) {
      throw new TransferValidationError(`Receive quantity cannot be negative for ${it.itemName}.`);
    }
    if (recvQty > it.inTransitQty) {
      throw new TransferValidationError(
        `Receive quantity (${recvQty}) cannot exceed in-transit quantity (${it.inTransitQty}) for ${it.itemName}.`
      );
    }

    newlyReceivedQty = roundQty(newlyReceivedQty + recvQty);
    const nextInTransit = Math.max(0, roundQty(it.inTransitQty - recvQty));
    const nextReceived = roundQty(it.receivedQty + recvQty);

    nextItems.push({
      ...it,
      inTransitQty: nextInTransit,
      receivedQty: nextReceived,
      remarks: input?.remarks !== undefined ? input.remarks : it.remarks,
    });

    if (recvQty > 0 && it.productId && transfer.toWarehouseId) {
      stockAdjustments.push({
        productId: it.productId,
        warehouseId: transfer.toWarehouseId,
        deltaQty: recvQty,
      });
    }
  }

  if (newlyReceivedQty <= 0) {
    throw new TransferValidationError('Please enter at least one item with Receive Qty > 0.');
  }

  const totalReceived = roundQty(nextItems.reduce((s, it) => s + it.receivedQty, 0));
  const totalInTransit = roundQty(nextItems.reduce((s, it) => s + it.inTransitQty, 0));
  const totalReturned = roundQty(nextItems.reduce((s, it) => s + it.returnQty, 0));

  const updatedTransfer: TransferRecord = {
    ...transfer,
    receiveDate,
    receiverName: receiverName || transfer.receiverName || 'Warehouse Receiver',
    receivedQty: totalReceived,
    inTransitQty: totalInTransit,
    returnQty: totalReturned,
    status: totalInTransit <= 0 ? 'Received' : 'Partially Received',
    items: nextItems,
  };

  return { updatedTransfer, stockAdjustments, newlyReceivedQty };
}

export function buildTransferReturn(params: {
  transfer: TransferRecord;
  returnId: string;
  returnCode: string;
  returnDate: string;
  reason: string;
  createdBy: string;
  itemReturns: Array<{ itemId?: string; productId?: string; returnQty: number; remarks?: string }>;
}): {
  updatedTransfer: TransferRecord;
  returnRecord: TransferReturnRecord;
} {
  const { transfer, returnId, returnCode, returnDate, reason, createdBy, itemReturns } = params;

  if (transfer.inTransitQty <= 0) {
    throw new TransferValidationError('No in-transit stock available to return.');
  }

  const returnMap = new Map<string, { returnQty: number; remarks?: string }>();
  for (const row of itemReturns || []) {
    const key = row.itemId || row.productId || '';
    if (key) returnMap.set(key, { returnQty: roundQty(row.returnQty), remarks: row.remarks });
  }

  const nextItems: TransferItemRecord[] = [];
  const returnItems: TransferReturnItem[] = [];
  let totalReturn = 0;

  for (let i = 0; i < transfer.items.length; i++) {
    const it = transfer.items[i];
    const input = returnMap.get(it.id) ?? returnMap.get(it.productId);
    const rQty = roundQty(input ? input.returnQty : 0);

    if (rQty < 0) {
      throw new TransferValidationError(`Return quantity cannot be negative for ${it.itemName}.`);
    }
    if (rQty > it.inTransitQty) {
      throw new TransferValidationError(
        `Return quantity (${rQty}) exceeds in-transit quantity (${it.inTransitQty}) for ${it.itemName}.`
      );
    }

    totalReturn = roundQty(totalReturn + rQty);
    nextItems.push({
      ...it,
      inTransitQty: Math.max(0, roundQty(it.inTransitQty - rQty)),
      returnQty: roundQty(it.returnQty + rQty),
    });

    if (rQty > 0) {
      returnItems.push({
        id: `${returnId}-it-${i + 1}`,
        transferItemId: it.id,
        productId: it.productId,
        itemCode: it.itemCode,
        itemCategory: it.itemCategory,
        itemName: it.itemName,
        uom: it.uom,
        returnQty: rQty,
        remarks: input?.remarks || reason,
      });
    }
  }

  if (totalReturn <= 0) {
    throw new TransferValidationError('Please enter at least one item with Return Qty > 0.');
  }

  const nextInTransit = roundQty(nextItems.reduce((s, it) => s + it.inTransitQty, 0));
  const nextReturnQty = roundQty(nextItems.reduce((s, it) => s + it.returnQty, 0));
  const nextReceivedQty = roundQty(nextItems.reduce((s, it) => s + it.receivedQty, 0));

  const updatedTransfer: TransferRecord = {
    ...transfer,
    inTransitQty: nextInTransit,
    returnQty: nextReturnQty,
    receivedQty: nextReceivedQty,
    status:
      nextInTransit <= 0
        ? nextReceivedQty > 0
          ? 'Partially Received'
          : 'Returned'
        : 'In Transit',
    items: nextItems,
  };

  const returnRecord: TransferReturnRecord = {
    id: returnId,
    returnCode,
    transferId: transfer.id,
    transferCode: transfer.transferCode,
    reqCode: transfer.reqCode,
    returnDate,
    fromOffice: transfer.fromOffice,
    fromWarehouseId: transfer.fromWarehouseId,
    fromWarehouse: transfer.fromWarehouse,
    toOffice: transfer.toOffice,
    toWarehouseId: transfer.toWarehouseId,
    toWarehouse: transfer.toWarehouse,
    returnQty: totalReturn,
    reason: reason || 'In-transit stock return',
    status: 'Pending',
    actionBy: createdBy,
    items: returnItems,
    createdAt: new Date().toISOString(),
  };

  return { updatedTransfer, returnRecord };
}

export function resolveTransferReturnDecision(params: {
  returnRecord: TransferReturnRecord;
  transfer: TransferRecord | undefined;
  decision: 'Approve' | 'Reject';
  actionBy: string;
}): {
  updatedReturn: TransferReturnRecord;
  updatedTransfer: TransferRecord | undefined;
  stockAdjustments: StockAdjustmentDelta[];
} {
  const { returnRecord, transfer, decision, actionBy } = params;

  if (returnRecord.status !== 'Pending') {
    throw new TransferValidationError(`Return ${returnRecord.returnCode} is already ${returnRecord.status}.`);
  }

  if (decision === 'Approve') {
    const stockAdjustments: StockAdjustmentDelta[] = [];
    for (const ri of returnRecord.items) {
      if (ri.productId && returnRecord.fromWarehouseId && ri.returnQty > 0) {
        stockAdjustments.push({
          productId: ri.productId,
          warehouseId: returnRecord.fromWarehouseId,
          deltaQty: ri.returnQty,
        });
      }
    }
    return {
      updatedReturn: {
        ...returnRecord,
        status: 'Approved',
        actionBy,
      },
      updatedTransfer: transfer,
      stockAdjustments,
    };
  }

  // Reject: restore quantities back onto transfer in-transit if transfer exists
  let updatedTransfer: TransferRecord | undefined = transfer;
  if (transfer) {
    const retItemMap = new Map<string, number>();
    for (const ri of returnRecord.items) {
      retItemMap.set(ri.transferItemId, roundQty(ri.returnQty));
    }
    const nextItems = transfer.items.map((it) => {
      const restore = retItemMap.get(it.id) || 0;
      if (restore <= 0) return it;
      return {
        ...it,
        inTransitQty: roundQty(it.inTransitQty + restore),
        returnQty: Math.max(0, roundQty(it.returnQty - restore)),
      };
    });
    const totalInTransit = roundQty(nextItems.reduce((s, it) => s + it.inTransitQty, 0));
    const totalReturn = roundQty(nextItems.reduce((s, it) => s + it.returnQty, 0));
    updatedTransfer = {
      ...transfer,
      inTransitQty: totalInTransit,
      returnQty: totalReturn,
      status: totalInTransit > 0 ? 'In Transit' : transfer.status,
      items: nextItems,
    };
  }

  return {
    updatedReturn: {
      ...returnRecord,
      status: 'Rejected',
      actionBy,
    },
    updatedTransfer,
    stockAdjustments: [],
  };
}
