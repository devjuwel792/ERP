import type { ConfirmOptions, PromptOptions } from '../context/ConfirmContext';
import {
  Trash2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RotateCcw,
  ShieldAlert,
  Send,
  Lock,
  Unlock,
  Archive,
  CreditCard,
  Layers,
} from 'lucide-react';

export const confirmTemplates = {
  delete: (recordName?: string, entityType: string = 'record'): ConfirmOptions => ({
    title: `Delete ${entityType}?`,
    message: `Are you sure you want to delete this ${entityType.toLowerCase()}? This action cannot be undone and will permanently adjust related registers.`,
    recordName,
    type: 'danger',
    icon: Trash2,
    confirmText: 'Yes, Delete',
    cancelText: 'Cancel',
  }),

  approve: (recordName?: string, entityType: string = 'request'): ConfirmOptions => ({
    title: `Approve ${entityType}?`,
    message: `Are you sure you want to approve this ${entityType.toLowerCase()}? This will progress it to the next workflow stage.`,
    recordName,
    type: 'success',
    icon: CheckCircle2,
    confirmText: 'Yes, Approve',
    cancelText: 'Cancel',
  }),

  reject: (recordName?: string, entityType: string = 'request'): PromptOptions => ({
    title: `Reject ${entityType}?`,
    message: `Are you sure you want to reject this ${entityType.toLowerCase()}? Please provide a valid justification below.`,
    recordName,
    type: 'danger',
    icon: XCircle,
    inputPrompt: 'Rejection Reason',
    inputPlaceholder: 'Explain reason for rejection...',
    inputRequired: true,
    confirmText: 'Reject Request',
    cancelText: 'Cancel',
  }),

  cancel: (recordName?: string, entityType: string = 'transaction'): ConfirmOptions => ({
    title: `Cancel ${entityType}?`,
    message: `Are you sure you want to cancel this ${entityType.toLowerCase()}? Active processing will be halted.`,
    recordName,
    type: 'warning',
    icon: AlertTriangle,
    confirmText: 'Yes, Cancel',
    cancelText: 'Keep It',
  }),

  void: (recordName?: string, entityType: string = 'document'): ConfirmOptions => ({
    title: `Void ${entityType}?`,
    message: `Are you sure you want to void this ${entityType.toLowerCase()}? Voiding will reverse linked accounting ledger entries.`,
    recordName,
    type: 'danger',
    icon: ShieldAlert,
    confirmText: 'Yes, Void',
    cancelText: 'Cancel',
  }),

  activate: (recordName?: string, entityType: string = 'item'): ConfirmOptions => ({
    title: `Activate ${entityType}?`,
    message: `Are you sure you want to activate this ${entityType.toLowerCase()}? It will become active and selectable across operations.`,
    recordName,
    type: 'success',
    icon: CheckCircle2,
    confirmText: 'Yes, Activate',
    cancelText: 'Cancel',
  }),

  deactivate: (recordName?: string, entityType: string = 'item'): ConfirmOptions => ({
    title: `Deactivate ${entityType}?`,
    message: `Are you sure you want to deactivate this ${entityType.toLowerCase()}? It will be archived and hidden from general selections.`,
    recordName,
    type: 'warning',
    icon: AlertTriangle,
    confirmText: 'Yes, Deactivate',
    cancelText: 'Cancel',
  }),

  submit: (recordName?: string, entityType: string = 'document'): ConfirmOptions => ({
    title: `Submit ${entityType}?`,
    message: `Are you sure you want to submit this ${entityType.toLowerCase()} for verification and processing?`,
    recordName,
    type: 'info',
    icon: Send,
    confirmText: 'Yes, Submit',
    cancelText: 'Cancel',
  }),

  bulkAction: (actionName: string, count: number, entityType: string = 'records'): ConfirmOptions => ({
    title: `${actionName} ${count} ${entityType}?`,
    message: `Are you sure you want to ${actionName.toLowerCase()} the ${count} selected ${entityType.toLowerCase()}?`,
    type: actionName.toLowerCase().includes('delete') || actionName.toLowerCase().includes('reject') ? 'danger' : 'warning',
    icon: Layers,
    confirmText: `Yes, ${actionName}`,
    cancelText: 'Cancel',
  }),

  payment: (voucherNo: string, amount: string | number, supplierName?: string): ConfirmOptions => ({
    title: 'Disburse Supplier Payment?',
    message: `Confirm payment disbursement of ৳${Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2 })} ${supplierName ? `to ${supplierName}` : ''}? This will update the General Ledger.`,
    recordName: voucherNo,
    type: 'success',
    icon: CreditCard,
    confirmText: 'Confirm Payment',
    cancelText: 'Cancel',
  }),

  lock: (recordName?: string, entityType: string = 'period'): ConfirmOptions => ({
    title: `Lock ${entityType}?`,
    message: `Locking this ${entityType.toLowerCase()} will prevent any further edits or entries by standard users.`,
    recordName,
    type: 'warning',
    icon: Lock,
    confirmText: 'Yes, Lock',
    cancelText: 'Cancel',
  }),

  unlock: (recordName?: string, entityType: string = 'period'): ConfirmOptions => ({
    title: `Unlock ${entityType}?`,
    message: `Unlocking this ${entityType.toLowerCase()} will allow authorized operators to post additional adjustments.`,
    recordName,
    type: 'info',
    icon: Unlock,
    confirmText: 'Yes, Unlock',
    cancelText: 'Cancel',
  }),

  archive: (recordName?: string, entityType: string = 'record'): ConfirmOptions => ({
    title: `Archive ${entityType}?`,
    message: `Move this ${entityType.toLowerCase()} to the cold storage archive?`,
    recordName,
    type: 'neutral',
    icon: Archive,
    confirmText: 'Yes, Archive',
    cancelText: 'Cancel',
  }),

  restore: (recordName?: string, entityType: string = 'record'): ConfirmOptions => ({
    title: `Restore ${entityType}?`,
    message: `Restore this ${entityType.toLowerCase()} back to active registry?`,
    recordName,
    type: 'success',
    icon: RotateCcw,
    confirmText: 'Yes, Restore',
    cancelText: 'Cancel',
  }),
};

