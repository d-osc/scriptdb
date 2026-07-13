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
      style: `position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: var(--bg-overlay); backdrop-filter: blur(${blurAmount}); display: ${displayStyle}; align-items: center; justify-content: center; z-index: 9999; opacity: ${overlayOpacity}; transition: opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1), backdrop-filter 0.3s cubic-bezier(0.4, 0, 0.2, 1);`,
      onclick: () => {
        show.value = false
      }
    },
      div({
        class: 'dialog-container',
        key: 'input-dialog-container',
        style: `background: var(--bg-panel); border: 1px solid var(--border-strong); border-radius: 8px; padding: 20px; min-width: 400px; max-width: 500px; box-shadow: var(--shadow-modal); transform: scale(${containerScale}) translateY(${containerTranslateY}); opacity: ${containerOpacity}; transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.25s cubic-bezier(0.4, 0, 0.2, 1);`,
        onclick: (e: MouseEvent) => {
          e.stopPropagation()
        }
      },
        div({ style: 'display: flex; align-items: center; gap: 12px; margin-bottom: 16px;' },
          h2({ style: 'margin: 0; font-size: 18px; color: var(--text-primary);' }, getTitle())
        ),
        p({ style: 'margin: 0 0 16px 0; color: var(--text-primary); line-height: 1.5; white-space: pre-wrap;' }, getMessage()),
        reactive(inputValue, (val) => inputEl({
          type: 'text',
          class: 'dialog-input',
          value: val,
          placeholder: getPlaceholder(),
          style: 'width: 100%; padding: 8px 12px; background: var(--bg-input); border: 1px solid var(--border-strong); border-radius: 4px; color: var(--text-primary); font-size: 14px; margin-bottom: 20px; box-sizing: border-box; transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);',
          onfocus: (e: Event) => {
            const input = e.target as HTMLInputElement
            input.style.borderColor = 'var(--accent)'
            input.style.boxShadow = '0 0 0 3px rgba(0, 122, 204, 0.25)'
            input.style.background = 'var(--bg-input)'
          },
          onblur: (e: Event) => {
            const input = e.target as HTMLInputElement
            input.style.borderColor = 'var(--border-strong)'
            input.style.boxShadow = 'none'
            input.style.background = 'var(--bg-input)'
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
            style: 'padding: 8px 20px; border: 1px solid var(--border-strong); background: var(--bg-input); color: var(--text-primary); border-radius: 4px; cursor: pointer; font-size: 14px; transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);',
            onmouseenter: (e: Event) => {
              const btn = e.target as HTMLButtonElement
              btn.style.background = 'var(--bg-hover)'
              btn.style.transform = 'translateY(-1px)'
              btn.style.boxShadow = '0 2px 8px var(--shadow-overlay)'
            },
            onmouseleave: (e: Event) => {
              const btn = e.target as HTMLButtonElement
              btn.style.background = 'var(--bg-input)'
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
            style: `padding: 8px 20px; border: none; background: ${getType() === 'error' ? 'var(--danger)' : getType() === 'warning' ? 'var(--warning)' : getType() === 'success' ? 'var(--success)' : 'var(--accent)'}; color: var(--text-on-accent); border-radius: 4px; cursor: pointer; font-size: 14px; transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);`,
            onmouseenter: (e: Event) => {
              const btn = e.target as HTMLButtonElement
              btn.style.filter = 'brightness(1.1)'
              btn.style.transform = 'translateY(-1px)'
              btn.style.boxShadow = '0 4px 12px var(--shadow-overlay)'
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
              btn.style.boxShadow = '0 2px 6px var(--shadow-overlay)'
            },
            onmouseup: (e: Event) => {
              const btn = e.target as HTMLButtonElement
              btn.style.transform = 'translateY(-1px)'
              btn.style.boxShadow = '0 4px 12px var(--shadow-overlay)'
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
