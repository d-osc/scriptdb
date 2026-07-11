import { div, h2, p, button, input as inputEl } from '@elitjs/el'
import { createState, reactive } from '@elitjs/state'
import type { State } from '@elitjs/core'

export interface InputDialogProps {
  show: State<boolean>
  title: State<string> | string
  message: State<string> | string
  type?: State<'error' | 'warning' | 'info' | 'success'> | 'error' | 'warning' | 'info' | 'success'
  value?: State<string> | string
  placeholder?: State<string> | string
  onConfirm?: State<((value: string) => void | Promise<void>) | null> | ((value: string) => void | Promise<void>)
  confirmText?: State<string> | string
  showCancel?: State<boolean> | boolean
  onCancel?: State<(() => void) | null> | (() => void)
}

export function InputDialog({
  show,
  title,
  message,
  type = 'info',
  value = '',
  placeholder = '',
  onConfirm,
  confirmText = 'OK',
  showCancel = false,
  onCancel
}: InputDialogProps) {
  // Create internal state for input value
  const inputValue = createState(typeof value === 'string' ? value : value.value)

  const getTitle = () => typeof title === 'string' ? title : title.value
  const getMessage = () => typeof message === 'string' ? message : message.value
  const getType = () => typeof type === 'string' ? type : type.value
  const getConfirmText = () => typeof confirmText === 'string' ? confirmText : confirmText.value
  const getShowCancel = () => typeof showCancel === 'boolean' ? showCancel : showCancel.value
  const getPlaceholder = () => typeof placeholder === 'string' ? placeholder : placeholder.value

  // Reset input value when dialog opens
  const resetValue = () => {
    inputValue.value = typeof value === 'string' ? value : value.value
  }

  return reactive(show, (visible) => {
    if (visible) resetValue()

    const displayStyle = visible ? 'flex' : 'none'
    const overlayOpacity = visible ? '1' : '0'
    const containerScale = visible ? '1' : '0.85'
    const containerOpacity = visible ? '1' : '0'
    const containerTranslateY = visible ? '0' : '20px'
    const blurAmount = visible ? '0px' : '4px'

    return div({
      class: 'dialog-overlay',
      key: 'input-dialog-overlay',
      style: `position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); backdrop-filter: blur(${blurAmount}); display: ${displayStyle}; align-items: center; justify-content: center; z-index: 9999; opacity: ${overlayOpacity}; transition: opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1), backdrop-filter 0.3s cubic-bezier(0.4, 0, 0.2, 1);`,
      onclick: () => {
        show.value = false
      }
    },
      div({
        class: 'dialog-container',
        key: 'input-dialog-container',
        style: `background: #252526; border: 1px solid #454545; border-radius: 8px; padding: 20px; min-width: 400px; max-width: 500px; box-shadow: 0 8px 32px rgba(0,0,0,0.5); transform: scale(${containerScale}) translateY(${containerTranslateY}); opacity: ${containerOpacity}; transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.25s cubic-bezier(0.4, 0, 0.2, 1);`,
        onclick: (e: MouseEvent) => {
          e.stopPropagation()
        }
      },
        div({ style: 'display: flex; align-items: center; gap: 12px; margin-bottom: 16px;' },
          h2({ style: 'margin: 0; font-size: 18px; color: #cccccc;' }, getTitle())
        ),
        p({ style: 'margin: 0 0 16px 0; color: #cccccc; line-height: 1.5; white-space: pre-wrap;' }, getMessage()),
        reactive(inputValue, (val) => inputEl({
          type: 'text',
          class: 'dialog-input',
          value: val,
          placeholder: getPlaceholder(),
          style: 'width: 100%; padding: 8px 12px; background: #3c3c3c; border: 1px solid #454545; border-radius: 4px; color: #cccccc; font-size: 14px; margin-bottom: 20px; box-sizing: border-box; transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);',
          onfocus: (e: Event) => {
            const input = e.target as HTMLInputElement
            input.style.borderColor = '#007acc'
            input.style.boxShadow = '0 0 0 3px rgba(0, 122, 204, 0.25)'
            input.style.background = '#404040'
          },
          onblur: (e: Event) => {
            const input = e.target as HTMLInputElement
            input.style.borderColor = '#454545'
            input.style.boxShadow = 'none'
            input.style.background = '#3c3c3c'
          },
          oninput: (e: Event) => {
            inputValue.value = (e.target as HTMLInputElement).value
          },
          onkeydown: (e: KeyboardEvent) => {
            if (e.key === 'Enter') {
              const confirmFn = typeof onConfirm === 'function' ? onConfirm : onConfirm?.value
              show.value = false
              confirmFn?.(inputValue.value)
            }
          }
        })),
        div({ style: 'display: flex; gap: 10px; justify-content: flex-end;' },
          getShowCancel() ? button({
            class: 'dialog-btn dialog-btn-cancel',
            style: 'padding: 8px 20px; border: 1px solid #454545; background: #3c3c3c; color: #cccccc; border-radius: 4px; cursor: pointer; font-size: 14px; transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);',
            onmouseenter: (e: Event) => {
              const btn = e.target as HTMLButtonElement
              btn.style.background = '#4a4a4a'
              btn.style.transform = 'translateY(-1px)'
              btn.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.3)'
            },
            onmouseleave: (e: Event) => {
              const btn = e.target as HTMLButtonElement
              btn.style.background = '#3c3c3c'
              btn.style.transform = 'translateY(0)'
              btn.style.boxShadow = 'none'
            },
            onclick: () => {
              const cancelFn = typeof onCancel === 'function' ? onCancel : onCancel?.value
              show.value = false
              cancelFn?.()
            }
          }, 'Cancel') : null,
          button({
            class: 'dialog-btn dialog-btn-confirm',
            style: `padding: 8px 20px; border: none; background: ${getType() === 'error' ? '#f44336' : getType() === 'warning' ? '#ff9800' : getType() === 'success' ? '#4caf50' : '#007acc'}; color: white; border-radius: 4px; cursor: pointer; font-size: 14px; transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);`,
            onmouseenter: (e: Event) => {
              const btn = e.target as HTMLButtonElement
              btn.style.filter = 'brightness(1.1)'
              btn.style.transform = 'translateY(-1px)'
              btn.style.boxShadow = '0 4px 12px rgba(0, 122, 204, 0.4)'
            },
            onmouseleave: (e: Event) => {
              const btn = e.target as HTMLButtonElement
              btn.style.filter = 'brightness(1)'
              btn.style.transform = 'translateY(0)'
              btn.style.boxShadow = 'none'
            },
            onmousedown: (e: Event) => {
              const btn = e.target as HTMLButtonElement
              btn.style.transform = 'translateY(0) scale(0.98)'
              btn.style.boxShadow = '0 2px 6px rgba(0, 122, 204, 0.3)'
            },
            onmouseup: (e: Event) => {
              const btn = e.target as HTMLButtonElement
              btn.style.transform = 'translateY(-1px)'
              btn.style.boxShadow = '0 4px 12px rgba(0, 122, 204, 0.4)'
            },
            onclick: async () => {
              const confirmFn = typeof onConfirm === 'function' ? onConfirm : onConfirm?.value
              show.value = false
              await confirmFn?.(inputValue.value)
            }
          }, getConfirmText())
        )
      )
    )
  })
}
