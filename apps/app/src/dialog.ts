/**
 * Dialog Helper Functions
 * Provides helper functions for showing dialogs and getting user confirmation
 */

import { createState } from '@elitjs/state'
import type { State } from '@elitjs/core'
import type { DialogCallbacks } from './utils'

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

export interface InputDialogState {
  show: State<boolean>
  title: State<string>
  message: State<string>
  value: State<string>
  placeholder: State<string>
  type: State<'error' | 'warning' | 'info' | 'success'>
  confirmText: State<string>
  showCancel: State<boolean>
  onConfirm: State<((value: string) => void | Promise<void>) | null>
  onCancel: State<(() => void) | null>
}

export interface OpenDialogOptions {
  title: string
  message: string
  type?: 'error' | 'warning' | 'info' | 'success'
  confirmText?: string
  showCancel?: boolean
  onConfirm?: (() => void | Promise<void>) | null
  onCancel?: (() => void) | null
}

export interface OpenInputDialogOptions {
  title: string
  message: string
  value: string
  placeholder?: string
  type?: 'error' | 'warning' | 'info' | 'success'
  confirmText?: string
  showCancel?: boolean
  onConfirm?: ((value: string) => void | Promise<void>) | null
  onCancel?: (() => void) | null
}

export function openDialog(dialog: DialogState, options: OpenDialogOptions) {
  dialog.title.value = options.title
  dialog.message.value = options.message
  dialog.type.value = options.type || 'info'
  dialog.confirmText.value = options.confirmText || 'OK'
  dialog.showCancel.value = options.showCancel === true
  dialog.onConfirm.value = options.onConfirm || null
  dialog.onCancel.value = options.onCancel || null
  dialog.show.value = true
}

export function openInputDialog(dialog: InputDialogState, options: OpenInputDialogOptions) {
  dialog.title.value = options.title
  dialog.message.value = options.message
  dialog.value.value = options.value
  dialog.placeholder.value = options.placeholder || ''
  dialog.type.value = options.type || 'info'
  dialog.confirmText.value = options.confirmText || 'OK'
  dialog.showCancel.value = options.showCancel === true
  dialog.onConfirm.value = options.onConfirm || null
  dialog.onCancel.value = options.onCancel || null
  dialog.show.value = true
}

export function createDialogCallbacks(
  dialog: DialogState,
  inputDialog: InputDialogState
): DialogCallbacks {
  return {
    showConfirm: (params) => {
      openDialog(dialog, {
        title: params.title,
        message: params.message,
        type: 'warning',
        confirmText: 'Continue',
        showCancel: true,
        onConfirm: params.onConfirm,
        onCancel: params.onCancel
      })
    },
    showInput: (params) => {
      openInputDialog(inputDialog, {
        title: params.title,
        message: params.message,
        value: params.value,
        placeholder: params.placeholder,
        type: 'info',
        confirmText: 'OK',
        showCancel: true,
        onConfirm: params.onConfirm,
        onCancel: params.onCancel
      })
    }
  }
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
