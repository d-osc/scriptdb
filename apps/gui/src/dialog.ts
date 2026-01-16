/**
 * Dialog Helper Functions
 * Provides helper functions for showing dialogs and getting user confirmation
 */

import { createState } from 'elit/state'
import type { State } from 'elit'

export interface ConfirmOptions {
  title: string
  message: string
  type?: 'warning' | 'info' | 'error'
  confirmText?: string
  cancelText?: string
  onConfirm: () => void
  onCancel?: () => void
}

export interface DialogState {
  show: State<boolean>
  title: State<string>
  message: State<string>
  type: State<'error' | 'warning' | 'info' | 'success'>
  confirmText: State<string>
  showCancel: State<boolean>
  onConfirm: State<(() => void | Promise<void>) | null>
  onCancel: State<(() => void) | null>
}

/**
 * Create dialog state for showing confirmation dialogs
 * This replaces the native confirm() function
 */
export function createConfirmDialog(
  title: string,
  message: string,
  onConfirm: () => void,
  onCancel?: () => void,
  options?: {
    type?: 'warning' | 'info' | 'error'
    confirmText?: string
    cancelText?: string
  }
): DialogState {
  return {
    show: createState(true),
    title: createState(title),
    message: createState(message),
    type: createState(options?.type || 'warning'),
    confirmText: createState(options?.confirmText || 'Confirm'),
    showCancel: createState(true),
    onConfirm: createState(() => {
      onConfirm()
    }),
    onCancel: createState(onCancel || (() => {}))
  }
}

/**
 * Create alert dialog state for showing messages
 * This replaces the native alert() function
 */
export function createAlertDialog(
  title: string,
  message: string,
  onOk: () => void,
  options?: {
    type?: 'error' | 'warning' | 'info' | 'success'
    okText?: string
  }
): DialogState {
  return {
    show: createState(true),
    title: createState(title),
    message: createState(message),
    type: createState(options?.type || 'info'),
    confirmText: createState(options?.okText || 'OK'),
    showCancel: createState(false),
    onConfirm: createState(() => {
      onOk()
    }),
    onCancel: createState(null)
  }
}
