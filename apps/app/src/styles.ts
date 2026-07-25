import { CreateStyle } from '@elitjs/style'

// Application styles
const css = new CreateStyle()

// Global styles
css.add({
  // Root variables â€” dark theme defaults
  ':root': {
    fontFamily: 'Inter, system-ui, Avenir, Helvetica, Arial, sans-serif',
    lineHeight: 1.5,
    fontWeight: 400,
    color: 'rgba(255, 255, 255, 0.87)',
    backgroundColor: '#242424',
    fontSynthesis: 'none',
    textRendering: 'optimizeLegibility',
    WebkitFontSmoothing: 'antialiased',
    MozOsxFontSmoothing: 'grayscale',
    // Theme tokens
    '--bg-app': '#242424',
    '--bg-panel': '#1a1a1a',
    '--bg-panel-inset': '#2a2a2a',
    '--bg-editor': '#1e1e1e',
    '--bg-header': '#1a1a1a',
    '--bg-hover': '#2a2a2a',
    '--bg-editor-header': '#2d2d30',
    '--bg-tab': '#202124',
    '--bg-tab-hover': '#292a2d',
    '--bg-tab-active': '#1e1e1e',
    '--text-tab': 'rgba(255, 255, 255, 0.5)',
    '--text-tab-hover': 'rgba(255, 255, 255, 0.85)',
    '--text-tab-active': '#ffffff',
    '--border-subtle': '#333',
    '--border-strong': '#454545',
    '--text-primary': 'rgba(255, 255, 255, 0.87)',
    '--text-muted': 'rgba(255, 255, 255, 0.6)',
    '--text-faint': 'rgba(255, 255, 255, 0.4)',
    '--text-on-accent': '#ffffff',
    '--accent': '#007acc',
    '--accent-hover': '#1177bb',
    '--success': '#4caf50',
    '--success-hover': '#66bb6a',
    '--danger': '#f44336',
    '--danger-hover': '#da190b',
    '--warning': '#ff9800',
    '--bg-input': '#3c3c3c',
    '--bg-badge': '#2a2a2a',
    '--bg-overlay': 'rgba(0, 0, 0, 0.75)',
    '--shadow-modal': '0 8px 32px rgba(0, 0, 0, 0.4)',
    '--shadow-overlay': 'rgba(0, 0, 0, 0.5)',
    // Syntax highlight (tree view)
    '--syntax-text': '#d4d4d4',
    '--syntax-key': '#9cdcfe',
    '--syntax-string': '#ce9178',
    '--syntax-number': '#b5cea8',
    '--syntax-boolean': '#569cd6',
    '--syntax-null': '#569cd6',
    '--syntax-bracket': '#ffd700',
    '--syntax-preview': '#808080',
    '--syntax-prompt': '#4caf50'
  },

  // Light theme overrides
  '[data-theme="light"]': {
    color: 'rgba(0, 0, 0, 0.87)',
    backgroundColor: '#f8f9fa',
    '--bg-app': '#f8f9fa',
    '--bg-panel': '#ffffff',
    '--bg-panel-inset': '#f0f2f5',
    '--bg-editor': '#ffffff',
    '--bg-header': '#fbfbfb',
    '--bg-hover': '#eaecef',
    '--bg-editor-header': '#ececee',
    '--bg-tab': '#e8eaed',
    '--bg-tab-hover': '#dadce0',
    '--bg-tab-active': '#ffffff',
    '--text-tab': 'rgba(0, 0, 0, 0.55)',
    '--text-tab-hover': 'rgba(0, 0, 0, 0.85)',
    '--text-tab-active': '#000000',
    '--border-subtle': '#e0e2e6',
    '--border-strong': '#c4c7cc',
    '--text-primary': 'rgba(0, 0, 0, 0.87)',
    '--text-muted': 'rgba(0, 0, 0, 0.6)',
    '--text-faint': 'rgba(0, 0, 0, 0.4)',
    '--text-on-accent': '#ffffff',
    '--accent': '#0078d4',
    '--accent-hover': '#106ebe',
    '--success': '#107c10',
    '--success-hover': '#0e6e0e',
    '--danger': '#d13438',
    '--danger-hover': '#a4262c',
    '--warning': '#ca5010',
    '--bg-input': '#ffffff',
    '--bg-badge': '#f0f2f5',
    '--bg-overlay': 'rgba(0, 0, 0, 0.45)',
    '--shadow-modal': '0 8px 32px rgba(0, 0, 0, 0.12)',
    '--shadow-overlay': 'rgba(0, 0, 0, 0.25)',
    // Syntax highlight (light variant â€” VS Code Light+)
    '--syntax-text': '#1e1e1e',
    '--syntax-key': '#0451a5',
    '--syntax-string': '#a31515',
    '--syntax-number': '#098658',
    '--syntax-boolean': '#0000ff',
    '--syntax-null': '#0000ff',
    '--syntax-bracket': '#1e1e1e',
    '--syntax-preview': '#6a9955',
    '--syntax-prompt': '#107c10'
  },

  // Global reset
  '*': {
    margin: 0,
    padding: 0,
    boxSizing: 'border-box'
  },

  // HTML & Body
  'html, body': {
    margin: 0,
    padding: 0,
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    backgroundColor: 'var(--bg-app)',
    color: 'var(--text-primary)'
  },

  'body': {
    display: 'flex',
    minWidth: '320px',
    minHeight: '100vh'
  },

  // Global scrollbar styling — thin, rounded, semi-transparent; adapts to the
  // active theme via --text-muted (light text in dark theme, dark in light).
  // Firefox uses scrollbar-width/scrollbar-color; webkit uses ::-webkit-*.
  '*': {
    scrollbarWidth: 'thin',
    scrollbarColor: 'color-mix(in srgb, var(--text-muted) 35%, transparent) transparent'
  },
  '*::-webkit-scrollbar': {
    width: '10px',
    height: '10px'
  },
  '*::-webkit-scrollbar-track': {
    background: 'transparent'
  },
  '*::-webkit-scrollbar-thumb': {
    backgroundColor: 'color-mix(in srgb, var(--text-muted) 35%, transparent)',
    borderRadius: '999px',
    border: '2px solid transparent',
    backgroundClip: 'padding-box'
  },
  '*::-webkit-scrollbar-thumb:hover': {
    backgroundColor: 'color-mix(in srgb, var(--text-muted) 55%, transparent)',
    backgroundClip: 'padding-box'
  },
  '*::-webkit-scrollbar-corner': {
    background: 'transparent'
  },

  // Root container
  '#root': {
    width: '100%',
    height: '100vh',
    overflow: 'hidden',
    backgroundColor: 'var(--bg-app)',
    display: 'flex',
    flexDirection: 'column'
  },

  // Default button styles
  'button': {
    borderRadius: '8px',
    border: '1px solid transparent',
    padding: '0.6em 1.2em',
    fontSize: '1em',
    fontWeight: 500,
    fontFamily: 'inherit',
    backgroundColor: '#1a1a1a',
    cursor: 'pointer',
    transition: 'border-color 0.25s'
  },

  'button:hover': {
    borderColor: '#646cff'
  },

  'button:focus, button:focus-visible': {
    outline: '4px auto -webkit-focus-ring-color'
  },

  // Default input styles
  'input, textarea': {
    backgroundColor: '#1a1a1a',
    border: '1px solid #333',
    borderRadius: '4px',
    padding: '0.5em',
    color: 'rgba(255, 255, 255, 0.87)',
    fontFamily: 'inherit',
    fontSize: '1em'
  },

  'input:focus, textarea:focus': {
    outline: 'none',
    borderColor: '#646cff'
  }
})

css.add({
  '.app': {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    width: '100%',
    flex: 1,
    paddingBottom: '20px'
  },

  // Fix reactive span wrappers
  '#root > span, .app > span, .main-content > span, .editor-container > span, .sidebar > span, .header > span, .header-left > span, .header-right > span, .editor-header > span, .form-actions > span, .output-panel > span, .oauth-login-section > span, .oauth-provider-grid > span': {
    display: 'contents'
  },

  // Connection Modal
  '.modal-overlay': {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000
  },

  '.connection-modal': {
    backgroundColor: 'var(--bg-panel)',
    borderRadius: '8px',
    padding: '2rem',
    maxWidth: '480px',
    width: '90%',
    boxShadow: 'var(--shadow-modal)',
    border: '1px solid var(--border-subtle)'
  },

  '.modal-header': {
    textAlign: 'center',
    marginBottom: '1.5rem'
  },

  '.modal-header h1': {
    fontSize: '1.5rem',
    marginBottom: '0.5rem',
    fontWeight: 500,
    color: 'var(--text-primary)'
  },

  '.modal-header p': {
    color: 'var(--text-muted)',
    fontSize: '0.875rem',
    margin: 0
  },

  '.connection-form': {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },

  '.form-section': {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.375rem'
  },

  '.form-section label': {
    fontWeight: 400,
    fontSize: '0.813rem',
    color: 'var(--text-muted)'
  },

  '.form-section input[type="text"], .form-section input[type="password"], .form-section input[type="number"]': {
    padding: '0.5rem 0.75rem',
    fontSize: '0.875rem',
    borderRadius: '4px',
    backgroundColor: 'var(--bg-input)',
    border: '1px solid var(--border-strong)',
    color: 'var(--text-primary)',
    outline: 'none',
    transition: 'border-color 0.15s'
  },

  '.form-section select, .connection-type-select': {
    padding: '0.5rem 0.75rem',
    fontSize: '0.875rem',
    borderRadius: '4px',
    backgroundColor: 'var(--bg-input)',
    border: '1px solid var(--border-strong)',
    color: 'var(--text-primary)',
    outline: 'none',
    transition: 'border-color 0.15s',
    width: '100%',
    cursor: 'pointer'
  },

  '.form-section select:focus, .connection-type-select:focus': {
    borderColor: 'var(--accent)'
  },

  '.form-section input[type="text"]:focus, .form-section input[type="password"]:focus, .form-section input[type="number"]:focus': {
    borderColor: 'var(--accent)'
  },

  '.form-section input[type="text"]::placeholder, .form-section input[type="password"]::placeholder, .form-section input[type="number"]::placeholder': {
    color: 'var(--text-faint)'
  },

  '.form-section .checkbox-label': {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    cursor: 'pointer',
    fontWeight: 400,
    fontSize: '0.875rem',
    color: 'var(--text-primary)',
    userSelect: 'none'
  },

  '.form-section .checkbox-label input[type="checkbox"]': {
    width: '16px',
    height: '16px',
    cursor: 'pointer',
    accentColor: '#007acc'
  },

  '.form-row': {
    display: 'grid',
    gridTemplateColumns: '1fr 100px',
    gap: '0.75rem'
  },

  '.auth-fields': {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    marginTop: '0.25rem'
  },

  '.form-section .checkbox-label.disabled': {
    color: 'var(--text-faint)',
    cursor: 'not-allowed'
  },

  '.form-section .checkbox-label.disabled input[type="checkbox"]': {
    cursor: 'not-allowed'
  },

  '.oauth-login-section': {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },

  '.oauth-divider': {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    color: 'var(--text-faint)',
    fontSize: '10px',
    textTransform: 'uppercase',
    letterSpacing: '0.08em'
  },

  '.oauth-divider::before, .oauth-divider::after': {
    content: '""',
    flex: 1,
    height: '1px',
    backgroundColor: 'var(--border-subtle)'
  },

  '.oauth-provider-grid': {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '9px'
  },

  '.oauth-provider-btn': {
    minHeight: '40px',
    padding: '0 12px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    border: '1px solid var(--border-strong)',
    borderRadius: '7px',
    backgroundColor: 'var(--bg-input)',
    color: 'var(--text-primary)',
    cursor: 'pointer',
    fontSize: '12px',
    fontWeight: 600,
    transition: 'border-color 150ms ease, background-color 150ms ease, transform 150ms ease'
  },

  '.oauth-provider-btn:hover:not(:disabled)': {
    borderColor: 'color-mix(in srgb, var(--accent) 55%, var(--border-strong))',
    backgroundColor: 'color-mix(in srgb, var(--accent) 7%, var(--bg-input))',
    transform: 'translateY(-1px)'
  },

  '.oauth-provider-btn:focus-visible': {
    outline: '2px solid color-mix(in srgb, var(--accent) 55%, transparent)',
    outlineOffset: '2px'
  },

  '.oauth-provider-btn:disabled': {
    opacity: 0.48,
    cursor: 'not-allowed'
  },

  '.oauth-provider-icon': {
    width: '18px',
    height: '18px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center'
  },

  '.oauth-provider-icon.google-mark': {
    borderRadius: '50%',
    background: 'conic-gradient(from -45deg, #4285f4 0 25%, #34a853 0 43%, #fbbc05 0 68%, #ea4335 0 84%, #4285f4 0)',
    color: '#fff',
    fontSize: '11px',
    fontWeight: 800,
    lineHeight: 1
  },

  '.oauth-provider-hint': {
    margin: '-2px 0 0',
    color: 'var(--text-faint)',
    fontSize: '10px',
    lineHeight: 1.4,
    textAlign: 'center'
  },

  '.oauth-provider-hint.error': {
    color: 'var(--danger, #e06c75)'
  },

  '.oauth-provider-hint.warning': {
    color: 'var(--warning, #d7a84b)'
  },

  '.signin-modal': {
    maxWidth: '400px',
    padding: '30px'
  },

  '.signin-modal-header': {
    marginBottom: '22px'
  },

  '.signin-modal-header h1': {
    fontSize: '22px',
    fontWeight: 650
  },

  '.signin-provider-section': {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },

  '.signin-provider-list': {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },

  '.signin-provider-btn': {
    width: '100%',
    minHeight: '48px',
    fontSize: '13px',
    borderRadius: '8px'
  },

  '.form-actions': {
    marginTop: '0.5rem',
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },

  '.form-actions .btn-primary': {
    flex: 1,
    width: 'auto'
  },

  '.btn-primary': {
    width: '100%',
    padding: '0.625rem 1rem',
    backgroundColor: 'var(--accent)',
    color: 'var(--text-on-accent)',
    border: 'none',
    borderRadius: '4px',
    fontSize: '0.875rem',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'background-color 0.15s'
  },

  '.btn-primary:hover:not(:disabled)': {
    backgroundColor: 'var(--accent-hover)'
  },

  '.btn-primary:disabled': {
    backgroundColor: 'var(--bg-input)',
    color: 'var(--text-faint)',
    cursor: 'not-allowed'
  },

  // Header
  '.header': {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1rem 1.5rem',
    backgroundColor: 'var(--bg-header)',
    borderBottom: '1px solid var(--border-subtle)'
  },

  '.header-left': {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    // flex: 1
    height: '30px'
  },

  '.header-left h1': {
    fontSize: '1.5rem',
    fontWeight: 600
  },

  '.version-badge': {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '0.25rem 0.5rem',
    backgroundColor: 'var(--bg-badge)',
    borderRadius: '4px',
    fontSize: '0.75rem',
    color: 'var(--success)',
    fontWeight: 600,
    border: '1px solid var(--border-subtle)'
  },

  '.header-center': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1
  },

  '.connection-info': {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '0.35rem 0.75rem',
    backgroundColor: 'var(--bg-badge)',
    borderRadius: '4px',
    fontSize: '0.9rem',
    color: 'var(--text-muted)'
  },

  '.header-right': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '1rem',
    // flex: 1
  },

  '.disconnect-btn': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    backgroundColor: 'transparent',
    color: 'var(--danger)',
    border: '1px solid var(--danger)',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 500,
    fontFamily: 'inherit',
    transition: 'background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease'
  },

  '.disconnect-btn:hover': {
    backgroundColor: 'var(--danger)',
    color: 'var(--text-on-accent)',
    borderColor: 'var(--danger)'
  },

  '.disconnect-btn:active': {
    backgroundColor: 'var(--danger-hover)',
    borderColor: 'var(--danger-hover)'
  },

  '.disconnect-btn-text': {
    lineHeight: 1
  },

  '.header-signin-btn': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    padding: '7px 14px',
    backgroundColor: 'var(--accent)',
    color: 'var(--text-on-accent)',
    border: '1px solid var(--accent)',
    borderRadius: '7px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 600,
    fontFamily: 'inherit',
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.12)',
    transition: 'filter 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease'
  },

  '.header-signin-btn:hover': {
    filter: 'brightness(1.08)',
    boxShadow: '0 3px 8px rgba(0, 0, 0, 0.16)',
    transform: 'translateY(-1px)'
  },

  '.header-signin-btn:active': {
    transform: 'translateY(0)'
  },

  '.header-signin-btn-text': {
    lineHeight: 1
  },

  '.header-auth-session': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '10px',
    minWidth: 0,
    margin: 0,
    padding: 0,
    border: 'none',
    borderRadius: 0,
    background: 'transparent',
    boxShadow: 'none',
    color: 'inherit'
  },

  '.header-auth-user': {
    minWidth: 0,
    maxWidth: '220px',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    padding: '6px 10px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '999px',
    backgroundColor: 'var(--bg-badge)',
    color: 'var(--text-muted)',
    fontSize: '11px',
    fontWeight: 600
  },

  '.header-auth-dot': {
    width: '7px',
    height: '7px',
    flexShrink: 0,
    borderRadius: '50%',
    backgroundColor: 'var(--success)',
    boxShadow: '0 0 0 3px color-mix(in srgb, var(--success) 14%, transparent)'
  },

  '.header-auth-name': {
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },

  // Main Content
  '.main-content': {
    display: 'flex',
    flex: 1,
    overflow: 'hidden'
  },

  '.sidebar': {
    width: '250px',
    backgroundColor: 'var(--bg-panel)',
    borderRight: '1px solid var(--border-subtle)',
    display: 'flex',
    flexDirection: 'column'
  },

  '.sidebar-header': {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1rem',
    borderBottom: '1px solid var(--border-subtle)'
  },

  '.sidebar-header h3': {
    fontSize: '1rem',
    fontWeight: 600
  },

  '.sidebar-header button': {
    padding: '0.4rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--success)',
    backgroundColor: 'transparent',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    transition: 'all 0.2s'
  },

  '.sidebar-header button:hover': {
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    color: 'var(--success-hover)'
  },

  '.sidebar-search': {
    padding: '0.5rem 1rem'
  },

  '.search-input': {
    width: '100%',
    padding: '0.5rem',
    backgroundColor: 'var(--bg-app)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    color: 'var(--text-primary)',
    fontSize: '0.875rem'
  },

  '.search-input:focus': {
    outline: 'none',
    borderColor: 'var(--accent)'
  },

  '.search-input::placeholder': {
    color: 'var(--text-faint)'
  },

  '.database-tree': {
    padding: '0.5rem',
    overflowY: 'auto',
    overflowX: 'hidden'
  },

  '.server-group-header': {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem',
    borderRadius: '4px',
    cursor: 'pointer',
    userSelect: 'none',
    backgroundColor: 'var(--bg-hover)',
    marginBottom: '0.5rem',
    transition: 'background-color 0.2s'
  },

  '.server-group-header:hover': {
    backgroundColor: 'var(--bg-panel-inset)'
  },

  '.server-name': {
    flex: 1,
    fontSize: '0.9rem',
    fontWeight: 600,
    color: 'var(--accent)'
  },

  '.db-count': {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    backgroundColor: 'var(--bg-panel-inset)',
    padding: '0.125rem 0.5rem',
    borderRadius: '10px'
  },

  '.database-list': {
    listStyle: 'none',
    paddingLeft: '1rem',
    margin: 0
  },

  '.db-tree-item': {
    listStyle: 'none',
    marginBottom: '0.25rem'
  },

  '.db-item': {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem',
    borderRadius: '4px',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
    userSelect: 'none'
  },

  '.db-item:hover': {
    backgroundColor: 'var(--bg-hover)'
  },

  '.db-item.active': {
    backgroundColor: 'var(--bg-panel-inset)'
  },

  '.db-expand-icon': {
    width: '12px',
    fontSize: '0.7rem',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center'
  },

  '.db-name': {
    flex: 1,
    fontSize: '0.9rem'
  },

  '.highlight': {
    color: 'var(--accent)',
    fontWeight: 600
  },

  '.db-actions': {
    display: 'flex',
    gap: '0.25rem',
    opacity: 0,
    transition: 'opacity 0.2s'
  },

  '.db-item:hover .db-actions': {
    opacity: 1
  },

  '.db-actions button': {
    padding: '0.25rem',
    backgroundColor: 'transparent',
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    color: 'var(--text-muted)',
    borderRadius: '3px',
    transition: 'all 0.2s'
  },

  '.db-actions button:first-child:hover': {
    color: 'var(--success)',
    backgroundColor: 'rgba(76, 175, 80, 0.1)'
  },

  '.db-actions button:last-child:hover': {
    color: 'var(--danger)',
    backgroundColor: 'rgba(244, 67, 54, 0.1)'
  },

  '.db-details': {
    paddingLeft: '2rem',
    paddingTop: '0.25rem',
    paddingBottom: '0.5rem',
    fontSize: '0.8rem',
    color: 'var(--text-muted)'
  },

  '.db-detail-item': {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '0.25rem 0.5rem',
    borderRadius: '2px'
  },

  '.db-detail-item:hover': {
    backgroundColor: 'var(--bg-hover)'
  },

  '.db-detail-label': {
    color: 'var(--text-faint)'
  },

  '.db-detail-value': {
    color: 'var(--accent)',
    fontWeight: 500
  },

  // Editor Container
  '.editor-container': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden'
  },

  '.editor-column': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    minWidth: 0
  },

  '.editor-header': {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    backgroundColor: 'var(--bg-editor-header)',
    borderBottom: '1px solid var(--border-subtle)',
    height: '37px',
    paddingTop: '4px'
  },

  '.editor-tabs': {
    flex: 1,
    display: 'flex',
    overflowX: 'auto',
    overflowY: 'hidden',
    background: 'transparent',
    alignItems: 'flex-end',
    gap: '2px',
    paddingLeft: '8px'
  },

  '.editor-tabs::-webkit-scrollbar': {
    height: 0
  },

  '.tabs-wrapper': {
    display: 'flex',
    alignItems: 'flex-end',
    minWidth: 'min-content',
    height: '100%',
    gap: '2px'
  },

  '.editor-tab': {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '0 16px',
    background: 'var(--bg-tab)',
    border: 'none',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'all 0.08s ease',
    color: 'var(--text-tab)',
    fontSize: '13px',
    position: 'relative',
    height: '32px',
    borderRadius: '8px 8px 0 0',
    marginBottom: '-1px',
    minWidth: '120px',
    maxWidth: '240px'
  },

  '.editor-tab::before': {
    content: '""',
    position: 'absolute',
    bottom: 0,
    left: '-8px',
    width: '8px',
    height: '8px',
    background: 'transparent',
    borderBottomRightRadius: '8px',
    boxShadow: '4px 0 0 0 var(--bg-tab)',
    display: 'none'
  },

  '.editor-tab::after': {
    content: '""',
    position: 'absolute',
    bottom: 0,
    right: '-8px',
    width: '8px',
    height: '8px',
    background: 'transparent',
    borderBottomLeftRadius: '8px',
    boxShadow: '-4px 0 0 0 var(--bg-tab)',
    display: 'none'
  },

  '.editor-tab:hover': {
    background: 'var(--bg-tab-hover)',
    color: 'var(--text-tab-hover)'
  },

  '.editor-tab.active': {
    background: 'var(--bg-tab-active)',
    color: 'var(--text-tab-active)',
    zIndex: 1
  },

  '.editor-tab[draggable="true"]': {
    cursor: 'move'
  },

  '.editor-tab.active::before, .editor-tab.active::after': {
    display: 'block',
    boxShadow: '4px 0 0 0 var(--bg-tab-active)'
  },

  '.editor-tab.active::after': {
    boxShadow: '-4px 0 0 0 var(--bg-tab-active)'
  },

  '.tab-label': {
    userSelect: 'none',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    flex: 1,
    minWidth: 0
  },

  '.tab-execute-btn': {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '16px',
    height: '16px',
    padding: 0,
    background: 'var(--accent)',
    border: 'none',
    borderRadius: '2px',
    cursor: 'pointer',
    transition: 'all 0.08s ease',
    color: 'var(--text-on-accent)',
    flexShrink: 0
  },

  '.tab-execute-btn:hover:not(:disabled)': {
    background: 'var(--accent-hover)'
  },

  '.tab-execute-btn:disabled': {
    opacity: 0.3,
    cursor: 'not-allowed',
    background: 'var(--border-strong)'
  },

  '.tab-close': {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '16px',
    height: '16px',
    padding: 0,
    background: 'none',
    border: 'none',
    borderRadius: '3px',
    cursor: 'pointer',
    opacity: 0,
    transition: 'all 0.05s ease',
    color: 'inherit',
    flexShrink: 0
  },

  '.editor-tab:hover .tab-close, .editor-tab.active .tab-close': {
    opacity: 1
  },

  '.tab-close:hover': {
    background: 'var(--bg-hover)'
  },

  '.new-tab-btn': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '32px',
    height: '32px',
    padding: 0,
    background: 'none',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    color: 'var(--text-muted)',
    transition: 'all 0.08s ease',
    flexShrink: 0,
    marginLeft: '4px',
    marginBottom: '1px'
  },

  '.new-tab-btn:hover': {
    background: 'var(--bg-hover)',
    color: 'var(--text-primary)'
  },

  '.editor': {
    flex: 1,
    minHeight: '300px',
    overflow: 'hidden'
  },

  // Editor Groups (Split View)
  '.editor-groups': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden'
  },

  '.editor-groups.layout-horizontal': {
    flexDirection: 'row',
    gap: '1px'
  },

  '.editor-groups.layout-vertical': {
    flexDirection: 'column',
    gap: '1px'
  },

  '.editor-group': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    backgroundColor: 'var(--bg-editor)',
    position: 'relative'
  },

  '.editor-group-wrapper': {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    width: '100%',
    position: 'relative'
  },

  '.split-overlay': {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: 'none',
    zIndex: 1000
  },

  '.split-zone': {
    position: 'absolute',
    backgroundColor: 'rgba(0, 120, 212, 0.1)',
    border: '2px dashed rgba(0, 120, 212, 0.5)',
    pointerEvents: 'all',
    transition: 'background-color 0.15s ease, border-color 0.15s ease'
  },

  '.split-zone:hover': {
    backgroundColor: 'rgba(0, 120, 212, 0.2)',
    borderColor: 'rgba(0, 120, 212, 0.8)'
  },

  '.split-left': {
    top: 0,
    left: 0,
    bottom: 0,
    width: '20%'
  },

  '.split-right': {
    top: 0,
    right: 0,
    bottom: 0,
    width: '20%'
  },

  '.split-top': {
    top: 0,
    left: 0,
    right: 0,
    height: '20%'
  },

  '.split-bottom': {
    bottom: 0,
    left: 0,
    right: 0,
    height: '20%'
  },

  '.split-center': {
    top: '20%',
    left: '20%',
    right: '20%',
    bottom: '20%',
    border: '2px dashed rgba(0, 120, 212, 0.3)',
    backgroundColor: 'rgba(0, 120, 212, 0.05)'
  },

  // Bottom Bar
  '.bottom-bar': {
    position: 'fixed',
    bottom: 0,
    left: 0,
    right: 0,
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.15rem 0.5rem',
    backgroundColor: 'var(--bg-editor-header)',
    borderTop: '1px solid var(--border-subtle)',
    minHeight: '20px',
    gap: '1rem',
    zIndex: 100
  },

  '.bottom-bar-left': {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    overflow: 'hidden'
  },

  '.bottom-bar-right': {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem'
  },

  '.recently-closed': {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    overflow: 'hidden'
  },

  '.recently-closed-label': {
    fontSize: '0.6rem',
    color: 'var(--text-faint)',
    whiteSpace: 'nowrap'
  },

  '.recently-closed-tab': {
    padding: '0.05rem 0.35rem',
    fontSize: '0.6rem',
    backgroundColor: 'var(--bg-panel)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '2px',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    transition: 'all 0.15s',
    whiteSpace: 'nowrap',
    lineHeight: 1.3
  },

  '.recently-closed-tab:hover': {
    backgroundColor: 'var(--bg-hover)',
    borderColor: 'var(--border-strong)',
    color: 'var(--text-primary)'
  },

  '.bottom-bar-btn': {
    padding: '0.1rem 0.4rem',
    fontSize: '0.65rem',
    backgroundColor: 'var(--bg-panel)',
    border: '1px solid var(--border-strong)',
    borderRadius: '2px',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    transition: 'all 0.15s',
    whiteSpace: 'nowrap',
    lineHeight: 1.3
  },

  '.bottom-bar-btn:hover': {
    backgroundColor: 'var(--bg-hover)',
    borderColor: 'var(--accent)',
    color: 'var(--text-primary)'
  },

  '.bottom-bar-btn.active': {
    backgroundColor: 'var(--accent)',
    borderColor: 'var(--accent)',
    color: 'var(--text-on-accent)'
  },

  '.bottom-bar-btn.icon-only': {
    padding: '0.05rem 0.25rem',
    minWidth: '18px',
    fontSize: '0.6rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    lineHeight: 1.2
  },

  // Output Panel
  '.output-panel': {
    flexShrink: 0,
    borderTop: '1px solid var(--border-subtle)',
    backgroundColor: 'var(--bg-panel)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden'
  },

  '.resize-bar': {
    position: 'relative',
    top: '0',
    left: 0,
    right: 0,
    height: '6px',
    backgroundColor: 'transparent',
    cursor: 'ns-resize',
    zIndex: 1000,
    transition: 'background-color 0.2s',
    userSelect: 'none'
  },

  '.resize-bar:hover': {
    backgroundColor: 'var(--accent)',
    opacity: 0.5,
    height: '6px',
    top: '-3px'
  },

  '.resize-bar:active': {
    backgroundColor: 'var(--accent)',
    opacity: 0.9
  },

  '.output-header': {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.25rem 0.75rem',
    backgroundColor: 'var(--bg-editor-header)',
    borderBottom: '1px solid var(--border-subtle)',
    minHeight: '28px'
  },

  '.output-tabs': {
    display: 'flex',
    gap: '0.25rem'
  },

  '.output-header-actions': {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem'
  },

  '.output-tab': {
    padding: '0.2rem 0.6rem',
    backgroundColor: 'transparent',
    border: '1px solid transparent',
    borderRadius: '3px 3px 0 0',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    fontSize: '0.7rem',
    transition: 'all 0.15s',
    lineHeight: 1.3
  },

  '.output-tab:hover': {
    color: 'var(--text-primary)',
    backgroundColor: 'var(--bg-hover)'
  },

  '.output-tab.active': {
    color: 'var(--text-tab-active)',
    backgroundColor: 'var(--bg-tab-active)',
    borderColor: 'var(--border-strong)'
  },

  '.clear-shell-btn': {
    padding: '0.15rem 0.5rem',
    backgroundColor: 'var(--bg-badge)',
    border: '1px solid var(--border-strong)',
    borderRadius: '2px',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    fontSize: '0.65rem',
    transition: 'all 0.15s',
    lineHeight: 1.3
  },

  '.clear-shell-btn:hover': {
    backgroundColor: 'var(--bg-hover)',
    color: 'var(--text-primary)'
  },

  '.toggle-output-btn': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '20px',
    height: '20px',
    padding: 0,
    backgroundColor: 'transparent',
    border: 'none',
    borderRadius: '2px',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    fontSize: '1rem',
    lineHeight: 1,
    transition: 'all 0.2s'
  },

  '.toggle-output-btn:hover': {
    backgroundColor: 'var(--bg-hover)',
    color: 'var(--text-primary)'
  },

  '.output': {
    flex: 1,
    padding: '1rem',
    overflow: 'auto',
    fontFamily: "'Courier New', monospace",
    fontSize: '0.9rem',
    backgroundColor: 'var(--bg-editor)',
    color: 'var(--syntax-prompt)',
    whiteSpace: 'pre-wrap',
    wordWrap: 'break-word',
    margin: 0
  },

  // Shell Container
  '.shell-container': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'var(--bg-editor)',
    overflow: 'hidden'
  },

  '.shell-history': {
    flex: 1,
    padding: '1rem',
    overflowY: 'auto',
    fontFamily: "'Courier New', monospace",
    fontSize: '0.9rem'
  },

  '.shell-entry': {
    marginBottom: '1rem'
  },

  '.shell-command': {
    color: 'var(--syntax-prompt)',
    marginBottom: '0.25rem',
    fontWeight: 600
  },

  '.shell-output': {
    color: 'var(--text-primary)',
    backgroundColor: 'var(--bg-panel-inset)',
    padding: '0.5rem',
    borderRadius: '4px',
    marginLeft: '1rem',
    whiteSpace: 'pre-wrap',
    wordWrap: 'break-word',
    margin: 0
  },

  // Console Container
  '.console-container': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'var(--bg-editor)',
    overflow: 'hidden'
  },

  // Output Container
  '.output-container': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'var(--bg-editor)',
    overflow: 'auto',
    maxHeight: '100%'
  },

  '.console-selector': {
    marginRight: '0.5rem'
  },

  '.select-wrapper': {
    position: 'relative',
    display: 'inline-block'
  },

  '.console-select': {
    padding: '0.15rem 0.5rem',
    fontSize: '0.65rem',
    backgroundColor: 'var(--bg-hover)',
    border: '1px solid var(--border-strong)',
    borderRadius: '2px',
    color: 'var(--text-primary)',
    minWidth: '80px',
    lineHeight: 1.3
  },

  '.console-logs': {
    flex: 1,
    padding: '0.5rem',
    overflowY: 'auto',
    fontFamily: "'Courier New', monospace",
    fontSize: '0.75rem'
  },

  '.console-log': {
    marginBottom: '0.75rem',
    borderLeft: '3px solid #666',
    paddingLeft: '0.5rem'
  },

  '.console-log.console-log': {
    borderLeftColor: '#3b9eff'
  },

  '.console-log.console-warn': {
    borderLeftColor: '#ffab00'
  },

  '.console-log.console-error': {
    borderLeftColor: '#ff5252'
  },

  '.console-log.console-info': {
    borderLeftColor: '#00bfa5'
  },

  '.console-log-header': {
    display: 'flex',
    gap: '0.5rem',
    marginBottom: '0.25rem',
    fontSize: '0.7rem',
    cursor: 'pointer',
    userSelect: 'none'
  },

  '.console-log-header:hover': {
    backgroundColor: 'var(--bg-hover)'
  },

  '.console-expand-icon': {
    color: 'var(--text-muted)',
    fontSize: '0.6rem',
    display: 'inline-flex',
    alignItems: 'center',
    minWidth: '12px'
  },

  '.console-log-type': {
    fontWeight: 600,
    color: 'var(--text-muted)'
  },

  '.console-log-time': {
    color: 'var(--text-faint)',
    fontSize: '0.65rem'
  },

  '.console-log-content': {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem'
  },

  '.console-log-item': {
    margin: 0,
    padding: '0.25rem 0.5rem',
    backgroundColor: 'var(--bg-panel-inset)',
    borderRadius: '2px',
    whiteSpace: 'pre-wrap',
    wordWrap: 'break-word',
    color: 'var(--text-primary)',
    fontSize: '0.75rem',
    lineHeight: 1.4
  },

  '.console-object-wrapper': {
    display: 'flex',
    flexDirection: 'column'
  },

  '.console-object-header': {
    display: 'flex',
    gap: '0.5rem',
    alignItems: 'center',
    padding: '0.25rem 0.5rem',
    cursor: 'pointer',
    userSelect: 'none',
    borderRadius: '2px'
  },

  '.console-object-header:hover': {
    backgroundColor: 'var(--bg-hover)'
  },

  '.console-object-preview': {
    color: 'var(--accent)',
    fontSize: '0.75rem',
    fontStyle: 'italic'
  },

  // Tree view styles (VSCode-like)
  '.tree-view': {
    fontFamily: "'Consolas', 'Courier New', monospace",
    fontSize: '0.8rem',
    lineHeight: '1.5',
    padding: '0.5rem',
    color: 'var(--syntax-text)',
    userSelect: 'text',
    overflowY: 'auto',
    overflowX: 'auto',
    maxHeight: '100%'
  },

  '.tree-node': {
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
    cursor: 'pointer',
    padding: '0.125rem 0',
    userSelect: 'none'
  },

  '.tree-node:hover': {
    backgroundColor: 'var(--bg-hover)'
  },

  '.tree-expand-icon': {
    width: '12px',
    color: 'var(--text-muted)',
    fontSize: '0.7rem',
    display: 'inline-block',
    textAlign: 'center'
  },

  '.tree-bracket': {
    color: 'var(--syntax-bracket)',
    fontWeight: 'bold'
  },

  '.tree-preview': {
    color: 'var(--syntax-preview)',
    fontStyle: 'italic',
    fontSize: '0.75rem',
    marginLeft: '0.25rem'
  },

  '.tree-line': {
    display: 'flex',
    alignItems: 'center',
    padding: '0.125rem 0',
    gap: '0.25rem',
    lineHeight: '1.4'
  },

  '.tree-key': {
    color: 'var(--syntax-key)',
    fontWeight: '500'
  },

  '.tree-string': {
    color: 'var(--syntax-string)'
  },

  '.tree-number': {
    color: 'var(--syntax-number)'
  },

  '.tree-boolean': {
    color: 'var(--syntax-boolean)'
  },

  '.tree-null': {
    color: 'var(--syntax-null)',
    fontStyle: 'italic'
  },

  '.tree-undefined': {
    color: 'var(--syntax-null)',
    fontStyle: 'italic'
  },

  '.shell-input-container': {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.75rem 1rem',
    backgroundColor: 'var(--bg-panel)',
    borderTop: '1px solid var(--border-subtle)'
  },

  '.shell-prompt': {
    color: 'var(--syntax-prompt)',
    fontFamily: "'Courier New', monospace",
    fontSize: '1rem',
    fontWeight: 600
  },

  '.shell-input': {
    flex: 1,
    padding: '0.5rem',
    backgroundColor: 'var(--bg-editor)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    color: 'var(--text-primary)',
    fontFamily: "'Courier New', monospace",
    fontSize: '0.9rem',
    outline: 'none'
  },

  '.shell-input:focus': {
    borderColor: 'var(--success)'
  },

  // Empty state
  '.main-content.empty': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'var(--bg-panel)'
  },

  '.empty-state': {
    color: 'var(--text-faint)',
    fontSize: '1.2rem'
  },

  // Context Menu
  '.context-menu': {
    position: 'fixed',
    backgroundColor: 'var(--bg-panel)',
    border: '1px solid var(--border-strong)',
    borderRadius: '4px',
    boxShadow: 'var(--shadow-modal)',
    padding: '4px',
    zIndex: 10000,
    minWidth: '150px'
  },

  '.context-menu-item': {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    width: '100%',
    padding: '6px 12px',
    backgroundColor: 'transparent',
    border: 'none',
    borderRadius: '2px',
    color: 'var(--text-primary)',
    fontSize: '13px',
    cursor: 'pointer',
    transition: 'background-color 0.1s',
    textAlign: 'left'
  },

  '.context-menu-item:hover:not(:disabled)': {
    backgroundColor: 'var(--accent)'
  },

  '.context-menu-item:disabled': {
    color: 'var(--text-faint)',
    cursor: 'not-allowed'
  },

  '.context-menu-item svg': {
    flexShrink: 0
  },

  '.context-menu-separator': {
    height: '1px',
    backgroundColor: 'var(--border-strong)',
    margin: '4px 0'
  },

  // Activity Bar (right icon sidebar)
  '.activity-bar': {
    width: '48px',
    flexShrink: 0,
    backgroundColor: 'var(--bg-panel)',
    borderLeft: '1px solid var(--border-subtle)',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '8px 0'
  },

  '.activity-bar-top, .activity-bar-bottom': {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '4px'
  },

  '.activity-item': {
    width: '40px',
    height: '40px',
    padding: '0',
    border: 'none',
    borderRadius: '6px',
    background: 'transparent',
    color: 'var(--text-muted)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transition: 'background-color 0.15s, color 0.15s'
  },

  '.activity-item:hover': {
    backgroundColor: 'var(--bg-hover)',
    color: 'var(--text-primary)',
    borderColor: 'transparent'
  },

  '.activity-item:focus, .activity-item:focus-visible': {
    outline: 'none',
    backgroundColor: 'var(--bg-hover)'
  },

  '.activity-item.active': {
    color: 'var(--text-primary)',
    backgroundColor: 'var(--bg-hover)',
    boxShadow: 'inset 2px 0 0 0 var(--accent)'
  },

  '.activity-signout': {
    color: 'var(--text-faint)'
  },

  '.activity-signout:hover': {
    color: 'var(--danger)',
    backgroundColor: 'color-mix(in srgb, var(--danger) 8%, var(--bg-hover))'
  },

  // Database workspace â€” sidebar + editor-column row (only in database view)
  '.database-workspace': {
    flex: 1,
    display: 'flex',
    overflow: 'hidden',
    minWidth: 0
  },

  // Service workspace â€” sidebar + content row (mirrors database-workspace)
  '.service-workspace': {
    flex: 1,
    display: 'flex',
    overflow: 'hidden',
    minWidth: 0
  },

  '.service-sidebar': {
    flexShrink: 0
  },

  '.api-tree': {
    flex: 1,
    overflowY: 'auto',
    overflowX: 'hidden',
    padding: '0.5rem'
  },

  '.api-tree-empty': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '32px 16px',
    color: 'var(--text-muted)',
    fontSize: '0.9rem',
    textAlign: 'center'
  },

  '.api-tree-empty-text': {
    color: 'var(--text-muted)'
  },

  '.api-list': {
    listStyle: 'none',
    margin: 0,
    padding: 0
  },

  '.api-item-wrapper': {
    marginBottom: '0.125rem'
  },

  '.api-item': {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem',
    borderRadius: '4px',
    cursor: 'pointer',
    color: 'var(--text-primary)',
    transition: 'background-color 0.2s',
    userSelect: 'none'
  },

  '.api-item:hover': {
    backgroundColor: 'var(--bg-hover)'
  },

  '.api-item.active': {
    backgroundColor: 'var(--bg-panel-inset)'
  },

  '.api-method-badge': {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: '52px',
    padding: '2px 6px',
    borderRadius: '3px',
    fontSize: '0.7rem',
    fontWeight: 600,
    letterSpacing: '0.5px',
    color: '#fff',
    flexShrink: 0
  },

  '.method-get': { backgroundColor: '#2563eb' },
  '.method-post': { backgroundColor: '#16a34a' },
  '.method-put': { backgroundColor: '#ea580c' },
  '.method-patch': { backgroundColor: '#9333ea' },
  '.method-delete': { backgroundColor: '#dc2626' },

  '.api-info': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    minWidth: 0
  },

  '.api-path': {
    fontSize: '0.85rem',
    color: 'var(--text-primary)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },

  '.api-desc': {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },

  '.api-name-muted': {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    fontStyle: 'italic'
  },

  '.api-actions': {
    display: 'flex',
    gap: '0.25rem',
    opacity: 0,
    transition: 'opacity 0.15s'
  },

  '.api-item:hover .api-actions, .api-item.active .api-actions': {
    opacity: 1
  },

  '.api-actions button': {
    background: 'transparent',
    border: 'none',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    padding: '4px',
    borderRadius: '3px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center'
  },

  '.api-actions button:hover': {
    color: 'var(--text-primary)',
    backgroundColor: 'var(--bg-hover)'
  },

  // ===== API EDITOR =====
  '.api-editor': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    backgroundColor: 'var(--bg-app)',
    color: 'var(--text-primary)',
    minWidth: 0,
    minHeight: 0,
    padding: '16px 20px',
    gap: '12px'
  },

  '.api-editor-empty': {
    padding: '0',
    alignItems: 'center',
    justifyContent: 'center'
  },

  '.api-empty-state': {
    margin: 'auto',
    textAlign: 'center',
    color: 'var(--text-muted)',
    padding: '64px 32px'
  },

  '.api-editor-header': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    flexShrink: 0
  },

  '.api-editor-title-row': {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flex: 1,
    minWidth: 0,
    flexWrap: 'wrap'
  },

  '.api-editor-title': {
    fontSize: '20px',
    margin: '0',
    fontWeight: 600
  },

  '.api-editor-path': {
    fontFamily: 'monospace',
    fontSize: '0.9rem',
    color: 'var(--text-primary)',
    backgroundColor: 'var(--bg-panel-inset)',
    padding: '3px 8px',
    borderRadius: '3px',
    whiteSpace: 'nowrap'
  },

  '.api-editor-desc': {
    fontSize: '0.8rem',
    color: 'var(--text-muted)',
    fontStyle: 'italic',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    minWidth: 0,
    flex: '0 1 auto',
    maxWidth: '300px'
  },

  '.api-editor-actions': {
    display: 'flex',
    gap: '8px',
    flexShrink: 0
  },

  '.api-editor-tab-container': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    minHeight: 0,
    gap: '0'
  },

  '.api-editor-tabs': {
    display: 'flex',
    borderBottom: '1px solid var(--border-subtle)',
    gap: '0',
    flexShrink: 0
  },

  '.api-editor-tab': {
    padding: '8px 16px',
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    fontSize: '0.9rem',
    color: 'var(--text-muted)',
    borderBottom: '2px solid transparent',
    marginBottom: '-1px',
    fontFamily: 'inherit'
  },

  '.api-editor-tab:hover': {
    color: 'var(--text-primary)'
  },

  '.api-editor-tab.active': {
    color: 'var(--text-primary)',
    borderBottom: '2px solid var(--accent)',
    fontWeight: 500
  },

  '.api-tab-pane': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    minHeight: 0,
    paddingTop: '16px',
    gap: '12px'
  },

  '.api-tab-route': {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },

  '.api-tab-handler': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    minHeight: 0
  },

  '.api-handler-inline-field': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    minHeight: 0
  },

  '.api-handler-inline-field .api-form-textarea': {
    flex: 1,
    minHeight: 0,
    resize: 'none'
  },

  '.api-inline-editor-host': {
    flex: 1,
    minHeight: 0,
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px',
    overflow: 'hidden',
    backgroundColor: 'var(--bg-panel)'
  },

  '.api-run-pane': {
    gap: '12px'
  },

  '.api-run-toolbar': {
    display: 'flex',
    gap: '12px',
    alignItems: 'center',
    flexShrink: 0
  },

  '.api-run-toolbar-label': {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.4px',
    marginRight: 'auto'
  },

  '.api-run-split': {
    flex: 1,
    display: 'flex',
    gap: '16px',
    minHeight: 0
  },

  '.api-run-col': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    minWidth: 0,
    minHeight: 0
  },

  '.api-run-col .api-form-textarea': {
    flex: 1,
    minHeight: 0,
    resize: 'none'
  },

  '.api-run-output-body': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    minHeight: 0,
    overflow: 'auto',
    padding: '12px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    backgroundColor: 'var(--bg-panel)'
  },

  '.api-run-output-field': {
    flex: '0 0 auto',
    maxHeight: '50%'
  },

  '.api-run-output-field .api-form-textarea': {
    flex: '0 0 auto',
    maxHeight: '100%',
    minHeight: '80px',
    resize: 'none'
  },

  '.api-run-placeholder': {
    margin: 'auto',
    textAlign: 'center',
    color: 'var(--text-muted)',
    fontSize: '0.85rem',
    fontStyle: 'italic',
    padding: '24px'
  },

  '.api-run-actions': {
    display: 'flex',
    gap: '8px',
    alignItems: 'center'
  },

  '.api-run-result': {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    padding: '12px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    backgroundColor: 'var(--bg-panel)'
  },

  '.api-run-result.error': {
    borderColor: 'rgba(220, 38, 38, 0.5)',
    backgroundColor: 'rgba(220, 38, 38, 0.05)'
  },

  '.api-run-meta': {
    display: 'flex',
    gap: '12px',
    alignItems: 'center'
  },

  '.api-run-status': {
    fontSize: '0.85rem',
    fontWeight: 600,
    padding: '2px 8px',
    borderRadius: '3px'
  },

  '.api-run-status.ok': {
    backgroundColor: 'rgba(22, 163, 74, 0.15)',
    color: '#16a34a'
  },

  '.api-run-status.fail': {
    backgroundColor: 'rgba(220, 38, 38, 0.15)',
    color: '#dc2626'
  },

  '.api-run-logs': {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    padding: '8px',
    backgroundColor: 'var(--bg-panel-inset)',
    borderRadius: '4px',
    maxHeight: '200px',
    overflow: 'auto'
  },

  '.api-run-log-entry': {
    display: 'flex',
    gap: '8px',
    alignItems: 'flex-start',
    fontSize: '0.8rem',
    fontFamily: 'monospace'
  },

  '.api-run-log-text': {
    margin: '0',
    flex: '1',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    color: 'var(--text-primary)'
  },

  '.api-run-log-level-log': {
    color: 'var(--text-muted)',
    fontWeight: 600,
    minWidth: '48px'
  },

  '.api-run-log-level-info': {
    color: '#2563eb',
    fontWeight: 600,
    minWidth: '48px'
  },

  '.api-run-log-level-warn': {
    color: '#ea580c',
    fontWeight: 600,
    minWidth: '48px'
  },

  '.api-run-log-level-error': {
    color: '#dc2626',
    fontWeight: 600,
    minWidth: '48px'
  },

  '.api-run-log-level-debug': {
    color: 'var(--text-muted)',
    fontWeight: 600,
    minWidth: '48px'
  },

  // ===== Postman-like Run UI =====
  '.pm-url-bar': {
    display: 'flex',
    gap: '8px',
    alignItems: 'stretch',
    padding: '8px',
    backgroundColor: 'var(--bg-panel)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px'
  },

  '.pm-method-badge': {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '0 12px',
    borderRadius: '4px',
    fontWeight: 700,
    fontSize: '0.78rem',
    letterSpacing: '0.04em',
    minWidth: '64px',
    color: '#fff',
    backgroundColor: 'var(--accent)',
    flexShrink: 0
  },

  '.pm-method-badge.method-get': { backgroundColor: '#2563eb' },
  '.pm-method-badge.method-post': { backgroundColor: '#16a34a' },
  '.pm-method-badge.method-put': { backgroundColor: '#d97706' },
  '.pm-method-badge.method-patch': { backgroundColor: '#7c3aed' },
  '.pm-method-badge.method-delete': { backgroundColor: '#dc2626' },

  '.pm-url-input-wrap': {
    flex: 1,
    display: 'flex',
    alignItems: 'stretch'
  },

  '.pm-url-input': {
    flex: 1,
    width: '100%',
    padding: '0 12px',
    backgroundColor: 'var(--bg-input)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    font: 'inherit',
    fontFamily: 'var(--font-mono, ui-monospace, monospace)',
    fontSize: '0.85rem',
    outline: 'none'
  },

  '.pm-url-input:focus': {
    borderColor: 'var(--accent)'
  },

  '.pm-send-btn': {
    padding: '0 20px',
    borderRadius: '4px',
    fontWeight: 600,
    fontSize: '0.85rem',
    cursor: 'pointer',
    border: 'none',
    backgroundColor: 'var(--accent)',
    color: '#fff',
    flexShrink: 0
  },

  '.pm-send-btn:hover': {
    backgroundColor: 'var(--accent-hover, var(--accent))'
  },

  '.pm-send-btn:disabled': {
    opacity: 0.5,
    cursor: 'not-allowed'
  },

  '.pm-request': {
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
    minHeight: 0
  },

  '.pm-request-tabs': {
    borderBottom: '1px solid var(--border-subtle)',
    flexShrink: 0
  },

  '.pm-tab-count': {
    marginLeft: '6px',
    color: 'var(--text-muted)',
    fontSize: '0.75rem'
  },

  '.pm-section': {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    padding: '12px 4px'
  },

  '.pm-section-group': {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },

  '.pm-section-title': {
    fontSize: '0.75rem',
    fontWeight: 600,
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.06em'
  },

  '.pm-kv-row': {
    display: 'grid',
    gridTemplateColumns: '180px 1fr',
    gap: '8px',
    alignItems: 'center'
  },

  '.pm-kv-key': {
    fontFamily: 'var(--font-mono, ui-monospace, monospace)',
    fontSize: '0.83rem',
    color: 'var(--text-primary)',
    padding: '4px 8px',
    backgroundColor: 'var(--bg-hover)',
    borderRadius: '3px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },

  '.pm-kv-value': {
    width: '100%',
    padding: '4px 8px',
    backgroundColor: 'var(--bg-input)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '3px',
    font: 'inherit',
    fontSize: '0.85rem',
    outline: 'none'
  },

  '.pm-kv-value:focus': {
    borderColor: 'var(--accent)'
  },

  '.pm-hint': {
    fontSize: '0.78rem',
    color: 'var(--text-muted)',
    padding: '8px 10px',
    backgroundColor: 'var(--bg-hover)',
    borderRadius: '4px',
    lineHeight: 1.5
  },

  '.pm-empty': {
    padding: '24px 12px',
    color: 'var(--text-muted)',
    fontSize: '0.85rem',
    textAlign: 'center',
    backgroundColor: 'var(--bg-hover)',
    borderRadius: '4px'
  },

  '.pm-body-pane': {
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
    minHeight: 0,
    paddingTop: '8px'
  },

  '.pm-body-toolbar': {
    display: 'flex',
    gap: '6px',
    marginBottom: '6px'
  },

  '.pm-body-tag': {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '2px 8px',
    backgroundColor: 'var(--bg-hover)',
    color: 'var(--text-muted)',
    fontSize: '0.72rem',
    fontWeight: 600,
    borderRadius: '3px'
  },

  '.pm-body-tag-lang': {
    color: 'var(--accent)',
    backgroundColor: 'rgba(99, 102, 241, 0.1)'
  },

  '.pm-body-editor': {
    flex: 1,
    minHeight: '160px',
    resize: 'vertical',
    fontFamily: 'var(--font-mono, ui-monospace, monospace)',
    fontSize: '0.85rem',
    lineHeight: 1.6
  },

  '.pm-headers-pane': {
    paddingTop: '8px'
  },

  '.pm-headers-schema': {
    padding: '10px 12px',
    backgroundColor: 'var(--bg-input)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    fontFamily: 'var(--font-mono, ui-monospace, monospace)',
    fontSize: '0.83rem',
    color: 'var(--text-primary)',
    whiteSpace: 'pre-wrap',
    margin: 0
  },

  '.pm-response': {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    padding: '12px',
    backgroundColor: 'var(--bg-panel)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px',
    marginTop: '8px',
    minHeight: '200px'
  },

  '.pm-response-header': {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '12px',
    flexShrink: 0
  },

  '.pm-response-title': {
    fontSize: '0.85rem',
    fontWeight: 600,
    color: 'var(--text-primary)'
  },

  '.pm-response-meta': {
    display: 'flex',
    gap: '10px',
    alignItems: 'center',
    fontSize: '0.78rem',
    color: 'var(--text-muted)'
  },

  '.pm-status-badge': {
    display: 'inline-flex',
    padding: '2px 8px',
    borderRadius: '3px',
    fontSize: '0.72rem',
    fontWeight: 700,
    color: '#fff'
  },

  '.pm-status-ok': { backgroundColor: '#16a34a' },
  '.pm-status-fail': { backgroundColor: '#dc2626' },

  '.pm-response-empty': {
    padding: '32px 16px',
    color: 'var(--text-muted)',
    fontSize: '0.85rem',
    textAlign: 'center'
  },

  '.pm-response-error': {
    margin: 0
  },

  '.pm-response-body': {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    flex: 1,
    minHeight: 0
  },

  '.pm-response-tabs': {
    borderBottom: '1px solid var(--border-subtle)',
    flexShrink: 0
  },

  '.pm-response-output': {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    flex: 1,
    minHeight: 0
  },

  '.pm-response-toolbar': {
    display: 'flex',
    gap: '4px',
    flexShrink: 0
  },

  '.pm-format-btn': {
    padding: '3px 10px',
    fontSize: '0.72rem',
    cursor: 'pointer',
    backgroundColor: 'transparent',
    color: 'var(--text-muted)',
    border: '1px solid transparent',
    borderRadius: '3px'
  },

  '.pm-format-btn:hover': {
    backgroundColor: 'var(--bg-hover)',
    color: 'var(--text-primary)'
  },

  '.pm-format-btn.active': {
    backgroundColor: 'rgba(99, 102, 241, 0.12)',
    color: 'var(--accent)',
    borderColor: 'rgba(99, 102, 241, 0.3)'
  },

  '.pm-response-output-body': {
    flex: 1,
    minHeight: '120px',
    padding: '10px 12px',
    backgroundColor: 'var(--bg-input)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    fontFamily: 'var(--font-mono, ui-monospace, monospace)',
    fontSize: '0.83rem',
    color: 'var(--text-primary)',
    whiteSpace: 'pre-wrap',
    overflow: 'auto',
    margin: 0
  },

  '.api-btn': {
    padding: '6px 14px',
    borderRadius: '4px',
    fontSize: '0.85rem',
    fontWeight: 500,
    cursor: 'pointer',
    border: '1px solid var(--border-subtle)',
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--text-primary)'
  },

  '.api-btn:hover': {
    backgroundColor: 'var(--bg-hover)'
  },

  '.api-btn-primary': {
    backgroundColor: 'var(--accent)',
    color: '#fff',
    borderColor: 'var(--accent)'
  },

  '.api-btn-primary:hover': {
    backgroundColor: 'var(--accent-hover, var(--accent))'
  },

  '.api-btn-danger': {
    backgroundColor: 'transparent',
    color: '#dc2626',
    borderColor: 'rgba(220, 38, 38, 0.5)'
  },

  '.api-btn-danger:hover': {
    backgroundColor: 'rgba(220, 38, 38, 0.1)'
  },

  '.api-error': {
    padding: '10px 12px',
    borderRadius: '4px',
    backgroundColor: 'rgba(220, 38, 38, 0.1)',
    color: '#dc2626',
    fontSize: '0.85rem',
    border: '1px solid rgba(220, 38, 38, 0.3)',
    flexShrink: 0
  },

  '.api-form-row': {
    display: 'flex',
    gap: '12px',
    alignItems: 'flex-start'
  },

  '.api-form-field': {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    minWidth: 0
  },

  '.api-form-field-grow': {
    flex: 1,
    minWidth: 0
  },

  '.api-form-label': {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.4px'
  },

  '.api-form-input, .api-form-select': {
    padding: '6px 8px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--text-primary)',
    fontSize: '0.9rem',
    fontFamily: 'inherit'
  },

  '.api-form-input:focus, .api-form-select:focus, .api-form-textarea:focus': {
    outline: 'none',
    borderColor: 'var(--accent)'
  },

  '.api-form-textarea': {
    padding: '8px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--text-primary)',
    fontSize: '0.9rem',
    fontFamily: 'inherit',
    resize: 'vertical',
    width: '100%',
    boxSizing: 'border-box'
  },

  '.api-form-code': {
    fontFamily: 'monospace',
    fontSize: '0.85rem',
    minHeight: '120px'
  },

  '.api-form-schema': {
    fontFamily: 'monospace',
    fontSize: '0.8rem',
    minHeight: '120px'
  },

  '.api-form-schema.invalid': {
    borderColor: '#dc2626',
    backgroundColor: 'rgba(220, 38, 38, 0.05)'
  },

  '.api-schemas': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    minHeight: 0,
    alignItems: 'stretch'
  },

  '.api-schemas .api-form-field': {
    flex: 1,
    minHeight: 0
  },

  '.api-schemas .api-form-schema': {
    flex: 1,
    minHeight: 0,
    resize: 'none'
  },

  '.api-section-title': {
    fontSize: '1rem',
    fontWeight: 600,
    margin: '8px 0 0 0',
    color: 'var(--text-primary)'
  },

  '.api-handler-toggle': {
    display: 'inline-flex',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    overflow: 'hidden',
    alignSelf: 'flex-start',
    flexShrink: 0
  },

  '.api-tab': {
    padding: '6px 14px',
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    fontSize: '0.85rem',
    color: 'var(--text-muted)'
  },

  '.api-tab.active': {
    backgroundColor: 'var(--accent)',
    color: '#fff'
  },

  '.api-meta': {
    display: 'flex',
    gap: '16px',
    flexWrap: 'wrap',
    flexShrink: 0
  },

  '.api-meta-item': {
    fontSize: '0.75rem',
    color: 'var(--text-muted)'
  },

  '.service-content': {
    flex: 1,
    display: 'flex',
    overflow: 'hidden',
    backgroundColor: 'var(--bg-app)',
    color: 'var(--text-primary)',
    minWidth: 0,
    minHeight: 0
  },

  // View wrapper â€” one per top-level page (Home / Database / Service / Settings).
  // All views live in the DOM at once; inactive ones get `.hidden`.
  '.view': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    minWidth: 0,
    minHeight: 0
  },

  '.view.hidden': {
    display: 'none'
  },

  // Generic page (Home / Service / Settings)
  '.page': {
    flex: 1,
    overflow: 'auto',
    backgroundColor: 'var(--bg-app)',
    color: 'var(--text-primary)',
    minWidth: 0
  },

  '.page-inner': {
    maxWidth: '780px',
    margin: '0 auto',
    padding: '48px 32px'
  },

  '.page-title': {
    fontSize: '28px',
    fontWeight: 600,
    marginBottom: '8px',
    color: 'var(--text-primary)'
  },

  '.page-subtitle': {
    fontSize: '15px',
    color: 'var(--text-muted)',
    marginBottom: '32px',
    lineHeight: 1.6
  },

  '.page-placeholder': {
    marginTop: '24px',
    padding: '32px',
    border: '1px dashed var(--border-subtle)',
    borderRadius: '8px',
    textAlign: 'center' as const
  },

  '.page-placeholder-text': {
    fontSize: '16px',
    fontWeight: 500,
    color: 'var(--text-primary)',
    marginBottom: '8px'
  },

  '.page-placeholder-hint': {
    fontSize: '13px',
    color: 'var(--text-muted)',
    lineHeight: 1.5
  },

  // Home page
  '.home-signin-card': {
    display: 'grid',
    gridTemplateColumns: '48px minmax(0, 1fr) auto',
    alignItems: 'center',
    gap: '16px',
    padding: '20px',
    marginBottom: '16px',
    border: '1px solid color-mix(in srgb, var(--accent) 32%, var(--border-subtle))',
    borderRadius: '10px',
    background: 'linear-gradient(135deg, color-mix(in srgb, var(--accent) 8%, var(--bg-panel)), var(--bg-panel) 58%)',
    boxShadow: '0 5px 18px rgba(0, 0, 0, 0.05)'
  },

  '.home-signin-icon': {
    width: '48px',
    height: '48px',
    display: 'grid',
    placeItems: 'center',
    borderRadius: '12px',
    backgroundColor: 'var(--accent)',
    color: 'var(--text-on-accent)'
  },

  '.home-signin-card.authenticated': {
    gridTemplateColumns: '48px minmax(0, 1fr)',
    borderColor: 'color-mix(in srgb, var(--success) 34%, var(--border-subtle))',
    background: 'linear-gradient(135deg, color-mix(in srgb, var(--success) 8%, var(--bg-panel)), var(--bg-panel) 58%)'
  },

  '.home-signin-icon.authenticated': {
    backgroundColor: 'var(--success)'
  },

  '.home-signin-kicker.authenticated': {
    color: 'var(--success)'
  },

  '.home-signin-copy': {
    minWidth: 0
  },

  '.home-signin-kicker': {
    marginBottom: '3px',
    color: 'var(--accent)',
    fontSize: '9px',
    fontWeight: 700,
    letterSpacing: '0.13em'
  },

  '.home-signin-title': {
    margin: 0,
    color: 'var(--text-primary)',
    fontSize: '16px',
    fontWeight: 650
  },

  '.home-signin-description': {
    margin: '5px 0 10px',
    color: 'var(--text-muted)',
    fontSize: '12px',
    lineHeight: 1.45
  },

  '.home-signin-providers': {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '7px'
  },

  '.home-provider-chip': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    padding: '3px 8px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '999px',
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--text-muted)',
    fontSize: '10px',
    fontWeight: 600
  },

  '.home-google-mark': {
    display: 'inline-grid',
    placeItems: 'center',
    width: '14px',
    height: '14px',
    color: '#4285f4',
    fontSize: '11px',
    fontWeight: 800
  },

  '.home-signin-btn': {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '7px',
    minWidth: '104px',
    padding: '9px 16px',
    border: '1px solid var(--accent)',
    borderRadius: '7px',
    backgroundColor: 'var(--accent)',
    color: 'var(--text-on-accent)',
    cursor: 'pointer',
    fontFamily: 'inherit',
    fontSize: '13px',
    fontWeight: 600,
    transition: 'filter 0.15s ease, transform 0.15s ease'
  },

  '.home-signin-btn:hover': {
    filter: 'brightness(1.08)',
    transform: 'translateY(-1px)'
  },

  '.home-card': {
    padding: '24px',
    marginBottom: '20px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '8px',
    backgroundColor: 'var(--bg-panel)'
  },

  '.home-card.success': {
    borderColor: '#4caf50'
  },

  '.home-card-title': {
    fontSize: '16px',
    fontWeight: 600,
    marginBottom: '8px',
    color: 'var(--text-primary)'
  },

  '.home-card-text': {
    fontSize: '14px',
    color: 'var(--text-primary)',
    marginBottom: '8px',
    lineHeight: 1.6
  },

  '.home-card-hint': {
    fontSize: '13px',
    color: 'var(--text-muted)',
    lineHeight: 1.5
  },

  '.home-card code': {
    backgroundColor: 'var(--bg-hover)',
    padding: '2px 6px',
    borderRadius: '4px',
    fontSize: '13px',
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace'
  },

  '.home-connect-btn': {
    marginTop: '8px',
    padding: '10px 20px',
    border: 'none',
    borderRadius: '6px',
    backgroundColor: 'var(--accent)',
    color: 'var(--text-on-accent)',
    fontSize: '14px',
    fontWeight: 500,
    cursor: 'pointer'
  },

  '.home-connect-btn:hover': {
    filter: 'brightness(1.1)'
  },

  '.home-connections-section': {
    backgroundColor: 'var(--bg-panel)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '8px',
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px'
  },

  '.connections-header': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px'
  },

  '.connections-title': {
    margin: 0,
    fontSize: '15px',
    fontWeight: 600,
    color: 'var(--text-primary)',
    letterSpacing: '0.01em'
  },

  '.new-connection-btn': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    border: '1px solid var(--accent)',
    borderRadius: '6px',
    backgroundColor: 'transparent',
    color: 'var(--accent)',
    fontSize: '12px',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'background-color 0.15s ease, color 0.15s ease'
  },

  '.new-connection-btn:hover': {
    backgroundColor: 'var(--accent)',
    color: 'var(--text-on-accent)'
  },

  '.new-connection-btn-text': {
    lineHeight: 1
  },

  '.connection-list': {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },

  '.connection-card': {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 14px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px',
    backgroundColor: 'var(--bg-panel-inset)',
    cursor: 'pointer',
    transition: 'border-color 0.15s ease, background-color 0.15s ease'
  },

  '.connection-card:hover': {
    borderColor: 'var(--accent)',
    backgroundColor: 'var(--bg-hover)'
  },

  '.connection-card-icon': {
    width: '36px',
    height: '36px',
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '6px',
    backgroundColor: 'rgba(0, 122, 204, 0.1)',
    color: 'var(--accent)'
  },

  '.connection-card-body': {
    flex: 1,
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '3px'
  },

  '.connection-card-name': {
    fontSize: '14px',
    fontWeight: 600,
    color: 'var(--text-primary)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },

  '.connection-card-meta': {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '12px'
  },

  '.connection-card-uri': {
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
    color: 'var(--text-muted)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },

  '.connection-card-badge': {
    flexShrink: 0,
    padding: '2px 7px',
    borderRadius: '10px',
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--text-muted)',
    fontSize: '10px',
    fontWeight: 500,
    textTransform: 'uppercase',
    letterSpacing: '0.04em'
  },

  '.connection-card-actions': {
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    gap: '4px'
  },

  '.connection-card-action-btn': {
    width: '26px',
    height: '26px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0,
    border: '1px solid transparent',
    borderRadius: '4px',
    backgroundColor: 'transparent',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    transition: 'color 0.15s ease, background-color 0.15s ease, border-color 0.15s ease'
  },

  '.connection-card-action-btn:hover': {
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-subtle)'
  },

  '.connection-card-action-btn.danger:hover': {
    backgroundColor: 'rgba(244, 63, 94, 0.1)',
    color: 'var(--warning)',
    borderColor: 'rgba(244, 63, 94, 0.3)'
  },

  '.connections-empty': {
    padding: '32px 16px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '10px',
    textAlign: 'center',
    border: '1px dashed var(--border-strong)',
    borderRadius: '6px',
    backgroundColor: 'var(--bg-panel-inset)'
  },

  '.connections-empty-icon': {
    width: '56px',
    height: '56px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '50%',
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--text-muted)'
  },

  '.connections-empty-title': {
    fontSize: '14px',
    fontWeight: 600,
    color: 'var(--text-primary)'
  },

  '.connections-empty-hint': {
    fontSize: '12px',
    color: 'var(--text-muted)',
    maxWidth: '280px',
    lineHeight: 1.5
  },

  '.connections-empty-hint code': {
    padding: '1px 5px',
    borderRadius: '3px',
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--accent)',
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
    fontSize: '11px'
  },

  '.btn-secondary': {
    padding: '8px 16px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--text-primary)',
    fontSize: '13px',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'background-color 0.15s ease, border-color 0.15s ease'
  },

  '.btn-secondary:hover:not(:disabled)': {
    backgroundColor: 'var(--bg-hover)',
    borderColor: 'var(--border-strong)'
  },

  '.btn-secondary:disabled': {
    opacity: 0.5,
    cursor: 'not-allowed'
  },

  '.home-list': {
    listStyle: 'none',
    padding: 0,
    margin: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },

  '.home-list-item': {
    fontSize: '14px',
    color: 'var(--text-primary)',
    lineHeight: 1.6,
    paddingLeft: '16px',
    position: 'relative'
  },

  '.home-list-item::before': {
    content: '"\\203A"',
    position: 'absolute',
    left: 0,
    color: 'var(--accent)'
  },

  '.home-list-item code': {
    backgroundColor: 'var(--bg-hover)',
    padding: '2px 6px',
    borderRadius: '4px',
    fontSize: '13px',
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace'
  },

  // Database server management
  '.page-servers': {
    padding: '32px'
  },

  '.servers-page-inner': {
    width: '100%',
    maxWidth: '1240px',
    margin: '0 auto'
  },

  '.servers-page-header': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '16px',
    marginBottom: '24px'
  },

  '.servers-page-heading': {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    minWidth: 0
  },

  '.servers-page-icon': {
    width: '46px',
    height: '46px',
    borderRadius: '12px',
    display: 'grid',
    placeItems: 'center',
    flexShrink: 0,
    color: 'var(--accent)',
    backgroundColor: 'color-mix(in srgb, var(--accent) 10%, var(--bg-panel))',
    border: '1px solid color-mix(in srgb, var(--accent) 22%, var(--border-subtle))'
  },

  '.servers-page-title': {
    margin: 0,
    fontSize: '24px',
    lineHeight: 1.2,
    color: 'var(--text-primary)'
  },

  '.servers-page-subtitle': {
    margin: '5px 0 0',
    color: 'var(--text-muted)',
    fontSize: '13px',
    lineHeight: 1.5
  },

  '.servers-layout': {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1.55fr) minmax(320px, 0.85fr)',
    gap: '22px',
    alignItems: 'start'
  },

  '.servers-list-panel, .servers-create-panel': {
    border: '1px solid var(--border-subtle)',
    borderRadius: '12px',
    backgroundColor: 'var(--bg-panel)',
    boxShadow: '0 8px 28px rgba(0, 0, 0, 0.04)'
  },

  '.servers-list-panel': {
    padding: '22px',
    minHeight: '420px'
  },

  '.servers-list-heading': {
    paddingBottom: '18px',
    marginBottom: '18px',
    borderBottom: '1px solid var(--border-subtle)'
  },

  '.servers-list-heading h2, .servers-create-heading h2': {
    margin: 0,
    color: 'var(--text-primary)',
    fontSize: '16px',
    fontWeight: 650
  },

  '.servers-list-heading p, .servers-create-heading p': {
    margin: '5px 0 0',
    color: 'var(--text-muted)',
    fontSize: '12px',
    lineHeight: 1.5
  },

  '.servers-quota': {
    marginBottom: '18px',
    padding: '16px',
    border: '1px solid color-mix(in srgb, var(--accent) 18%, var(--border-subtle))',
    borderRadius: '10px',
    backgroundColor: 'color-mix(in srgb, var(--accent) 3%, var(--bg-app))'
  },

  '.servers-quota-heading': {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: '12px',
    marginBottom: '13px'
  },

  '.servers-quota-heading strong': {
    color: 'var(--text-primary)',
    fontSize: '12.5px',
    fontWeight: 650
  },

  '.servers-quota-heading p': {
    margin: '3px 0 0',
    color: 'var(--text-faint)',
    fontSize: '10.5px'
  },

  '.servers-quota-policy': {
    padding: '3px 8px',
    borderRadius: '999px',
    color: 'var(--accent)',
    backgroundColor: 'color-mix(in srgb, var(--accent) 11%, transparent)',
    fontSize: '9px',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.06em'
  },

  '.servers-quota-grid': {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: '12px 16px'
  },

  '.servers-quota-label': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    marginBottom: '6px',
    color: 'var(--text-muted)',
    fontSize: '10.5px'
  },

  '.servers-quota-label strong': {
    color: 'var(--text-primary)',
    fontSize: '11px',
    fontWeight: 650,
    fontVariantNumeric: 'tabular-nums'
  },

  '.servers-quota-track': {
    height: '5px',
    overflow: 'hidden',
    borderRadius: '999px',
    backgroundColor: 'color-mix(in srgb, var(--text-faint) 14%, transparent)'
  },

  '.servers-quota-fill': {
    display: 'block',
    height: '100%',
    borderRadius: 'inherit',
    backgroundColor: 'var(--accent)',
    transition: 'width 0.3s ease',
    backgroundImage: 'linear-gradient(90deg, color-mix(in srgb, var(--accent) 80%, transparent), var(--accent))'
  },

  '.servers-quota-item.warning .servers-quota-fill': {
    backgroundColor: 'var(--warning)',
    backgroundImage: 'linear-gradient(90deg, color-mix(in srgb, var(--warning) 80%, transparent), var(--warning))'
  },

  '.servers-quota-item.full .servers-quota-fill': {
    backgroundColor: 'var(--danger)',
    backgroundImage: 'linear-gradient(90deg, color-mix(in srgb, var(--danger) 80%, transparent), var(--danger))'
  },

  '.servers-quota-caps': {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    marginTop: '13px',
    paddingTop: '11px',
    borderTop: '1px solid color-mix(in srgb, var(--accent) 12%, var(--border-subtle))',
    color: 'var(--text-faint)',
    fontSize: '10px'
  },

  '.servers-card-list': {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },

  '.servers-card': {
    padding: '16px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '12px',
    backgroundColor: 'var(--bg-app)',
    transition: 'border-color .15s ease, transform .15s ease, box-shadow .15s ease'
  },

  '.servers-card:hover': {
    borderColor: 'var(--border-strong)',
    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.04)'
  },

  '.servers-card-header': {
    display: 'flex',
    alignItems: 'center',
    gap: '12px'
  },

  '.servers-status-icon': {
    width: '40px',
    height: '40px',
    display: 'grid',
    placeItems: 'center',
    flexShrink: 0,
    borderRadius: '10px',
    color: 'var(--text-muted)',
    backgroundColor: 'var(--bg-hover)',
    position: 'relative'
  },

  '.servers-status-icon.running': {
    color: '#16853f',
    backgroundColor: 'rgba(22, 133, 63, 0.1)'
  },

  '.servers-status-icon.starting': {
    color: '#b06b00',
    backgroundColor: 'rgba(176, 107, 0, 0.1)'
  },

  '.servers-card-title-block': {
    minWidth: 0,
    flex: 1
  },

  '.servers-card-title-row': {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '8px'
  },

  '.servers-card-name': {
    color: 'var(--text-primary)',
    fontSize: '15px',
    fontWeight: 650,
    letterSpacing: '-0.01em'
  },

  '.servers-card-image': {
    marginTop: '4px',
    color: 'var(--text-faint)',
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
    fontSize: '11px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },

  '.servers-status-badge': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    padding: '3px 8px 3px 7px',
    borderRadius: '999px',
    color: 'var(--text-muted)',
    backgroundColor: 'var(--bg-hover)',
    fontSize: '10px',
    fontWeight: 650,
    textTransform: 'capitalize',
    letterSpacing: '0.01em'
  },

  '.servers-status-badge.running': {
    color: '#16853f',
    backgroundColor: 'rgba(22, 133, 63, 0.12)'
  },

  '.servers-status-badge.starting': {
    color: '#9a5b00',
    backgroundColor: 'rgba(176, 107, 0, 0.12)'
  },

  '.servers-status-dot': {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: 'currentColor',
    boxShadow: '0 0 0 0 currentColor'
  },

  '.servers-status-badge.running .servers-status-dot': {
    animation: 'servers-status-pulse 2.4s ease-out infinite'
  },

  '.servers-card-actions': {
    display: 'flex',
    alignItems: 'center',
    gap: '7px',
    flexShrink: 0
  },

  '.servers-primary-btn, .servers-secondary-btn, .servers-danger-btn': {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    minHeight: '32px',
    padding: '7px 11px',
    borderRadius: '7px',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'background-color 0.15s, border-color 0.15s, color 0.15s, box-shadow 0.15s, transform 0.08s ease, opacity 0.15s'
  },

  '.servers-primary-btn': {
    width: '100%',
    minHeight: '38px',
    border: '1px solid var(--accent)',
    color: 'var(--text-on-accent)',
    backgroundColor: 'var(--accent)'
  },

  '.servers-secondary-btn': {
    border: '1px solid var(--border-subtle)',
    color: 'var(--text-primary)',
    backgroundColor: 'var(--bg-panel)'
  },

  '.servers-danger-btn': {
    border: '1px solid color-mix(in srgb, var(--danger) 30%, var(--border-subtle))',
    color: 'var(--danger)',
    backgroundColor: 'transparent'
  },

  '.servers-primary-btn:hover:not(:disabled)': {
    backgroundColor: 'color-mix(in srgb, var(--accent) 92%, white 8%)',
    borderColor: 'color-mix(in srgb, var(--accent) 75%, black 25%)',
    boxShadow: '0 1px 2px color-mix(in srgb, var(--accent) 25%, transparent)'
  },

  '.servers-secondary-btn:hover:not(:disabled)': {
    backgroundColor: 'color-mix(in srgb, var(--accent) 8%, var(--bg-panel))',
    borderColor: 'color-mix(in srgb, var(--accent) 35%, var(--border-subtle))',
    color: 'var(--text-primary)'
  },

  '.servers-danger-btn:hover:not(:disabled)': {
    backgroundColor: 'color-mix(in srgb, var(--danger) 9%, transparent)',
    borderColor: 'color-mix(in srgb, var(--danger) 50%, var(--border-subtle))'
  },

  '.servers-primary-btn:active:not(:disabled), .servers-secondary-btn:active:not(:disabled), .servers-danger-btn:active:not(:disabled)': {
    transform: 'translateY(1px)'
  },

  '.servers-primary-btn:disabled, .servers-secondary-btn:disabled, .servers-danger-btn:disabled': {
    opacity: 0.55,
    cursor: 'not-allowed'
  },

  '.servers-create-submit': {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },

  '.servers-create-actions': {
    display: 'flex',
    gap: '8px'
  },

  '.servers-create-actions .servers-secondary-btn': {
    flex: '0 0 auto'
  },

  '.servers-create-actions .servers-primary-btn': {
    flex: '1 1 auto'
  },

  '.servers-field input[readonly]': {
    backgroundColor: 'var(--bg-hover)',
    color: 'var(--text-muted)',
    cursor: 'not-allowed'
  },

  '.servers-field input[readonly]:hover': {
    borderColor: 'var(--border-subtle)'
  },

  '.servers-field input[readonly]:focus': {
    borderColor: 'var(--border-subtle)',
    boxShadow: 'none'
  },

  '.servers-quota-blocked': {
    margin: 0,
    padding: '9px 10px',
    border: '1px solid color-mix(in srgb, var(--warning) 32%, var(--border-subtle))',
    borderRadius: '7px',
    color: 'color-mix(in srgb, var(--warning) 75%, var(--text-primary))',
    backgroundColor: 'color-mix(in srgb, var(--warning) 7%, var(--bg-panel))',
    fontSize: '10px',
    lineHeight: 1.45
  },

  '.servers-card-stats': {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(118px, 1fr))',
    gap: '8px',
    marginTop: '14px'
  },

  '.servers-card-stats > div': {
    padding: '10px 11px',
    borderRadius: '8px',
    backgroundColor: 'var(--bg-hover)',
    border: '1px solid color-mix(in srgb, var(--border-subtle) 60%, transparent)',
    display: 'flex',
    flexDirection: 'column',
    gap: '3px',
    transition: 'background-color .15s ease'
  },

  '.servers-card-stats > div:hover': {
    backgroundColor: 'color-mix(in srgb, var(--accent) 4%, var(--bg-hover))'
  },

  '.servers-card-stats span': {
    color: 'var(--text-faint)',
    fontSize: '9.5px',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.06em'
  },

  '.servers-card-stats strong': {
    color: 'var(--text-primary)',
    fontSize: '12.5px',
    fontWeight: 600,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    letterSpacing: '-0.005em'
  },

  '.servers-endpoints': {
    marginTop: '14px',
    paddingTop: '14px',
    borderTop: '1px solid var(--border-subtle)',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },

  '.servers-endpoint-row': {
    display: 'grid',
    gridTemplateColumns: '108px minmax(0, 1fr)',
    alignItems: 'center',
    gap: '4px 12px',
    padding: '6px 8px',
    margin: '-6px -8px',
    borderRadius: '7px',
    color: 'var(--text-muted)',
    fontSize: '11px',
    transition: 'background-color .14s ease'
  },

  '.servers-endpoint-row:hover': {
    backgroundColor: 'color-mix(in srgb, var(--accent) 3%, transparent)'
  },

  '.servers-endpoint-row > span': {
    color: 'var(--text-faint)',
    fontSize: '9.5px',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.06em'
  },

  '.servers-endpoint-row code': {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    color: 'var(--text-primary)',
    fontSize: '11.5px',
    fontFamily: 'var(--font-mono, ui-monospace, "SF Mono", Menlo, monospace)',
    letterSpacing: '-0.005em'
  },

  '.servers-endpoint-value': {
    display: 'flex',
    alignItems: 'center',
    gap: '7px',
    minWidth: 0
  },

  '.servers-endpoint-value code': {
    flex: '1 1 auto',
    minWidth: 0
  },

  '.servers-copy-btn': {
    flex: '0 0 auto',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '24px',
    height: '24px',
    padding: '0',
    borderRadius: '6px',
    border: '1px solid var(--border-subtle)',
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    transition: 'background-color .12s, color .12s, border-color .12s, transform .08s ease'
  },

  '.servers-copy-btn:hover': {
    backgroundColor: 'color-mix(in srgb, var(--accent) 14%, var(--bg-panel))',
    color: 'var(--accent)',
    borderColor: 'color-mix(in srgb, var(--accent) 40%, var(--border-subtle))'
  },

  '.servers-copy-btn:active': {
    transform: 'scale(0.92)'
  },

  '.servers-copy-btn.copied': {
    color: 'var(--success)',
    backgroundColor: 'color-mix(in srgb, var(--success) 10%, var(--bg-panel))',
    borderColor: 'color-mix(in srgb, var(--success) 45%, var(--border-subtle))'
  },

  '.servers-endpoint-host': {
    gridColumn: '2',
    display: 'flex',
    alignItems: 'center',
    gap: '7px',
    color: 'var(--text-faint)',
    fontSize: '10px',
    minWidth: 0,
    marginTop: '1px'
  },

  '.servers-endpoint-host span': {
    flex: '0 0 auto',
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    fontSize: '8.5px',
    fontWeight: 600
  },

  '.servers-endpoint-host code': {
    flex: '1 1 auto',
    minWidth: 0,
    color: 'var(--text-muted)',
    fontSize: '10.5px',
    fontFamily: 'var(--font-mono, ui-monospace, "SF Mono", Menlo, monospace)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },

  '.servers-public-domain': {
    marginTop: '6px',
    padding: '12px',
    border: '1px solid color-mix(in srgb, var(--accent) 22%, var(--border-subtle))',
    borderRadius: '9px',
    backgroundColor: 'color-mix(in srgb, var(--accent) 4%, var(--bg-panel))',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },

  '.servers-public-domain-title': {
    display: 'flex',
    alignItems: 'center',
    gap: '7px',
    color: 'var(--text-primary)',
    fontSize: '11px',
    fontWeight: 600,
    letterSpacing: '0.01em'
  },

  '.servers-public-dot': {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: 'var(--success)',
    boxShadow: '0 0 0 3px color-mix(in srgb, var(--success) 18%, transparent)'
  },

  '.servers-public-domain .servers-endpoint-row': {
    padding: '4px 6px',
    margin: '-4px -6px'
  },

  '.servers-public-domain .servers-endpoint-row:hover': {
    backgroundColor: 'color-mix(in srgb, var(--accent) 6%, transparent)'
  },

  '.servers-create-panel': {
    position: 'sticky',
    top: 0,
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    gap: '18px'
  },

  '.servers-create-heading': {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    paddingBottom: '18px',
    borderBottom: '1px solid var(--border-subtle)'
  },

  '.servers-create-icon': {
    width: '36px',
    height: '36px',
    display: 'grid',
    placeItems: 'center',
    flexShrink: 0,
    borderRadius: '9px',
    color: 'var(--accent)',
    backgroundColor: 'color-mix(in srgb, var(--accent) 11%, var(--bg-hover))',
    border: '1px solid color-mix(in srgb, var(--accent) 18%, transparent)'
  },

  '.servers-field': {
    display: 'flex',
    flexDirection: 'column',
    gap: '7px',
    color: 'var(--text-primary)',
    fontSize: '12px',
    fontWeight: 600,
    letterSpacing: '-0.005em'
  },

  '.servers-field input, .servers-field select, .servers-user-row input, .servers-cors-row input': {
    width: '100%',
    minWidth: 0,
    height: '38px',
    padding: '0 11px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '8px',
    outline: 'none',
    color: 'var(--text-primary)',
    backgroundColor: 'var(--bg-app)',
    fontSize: '12px',
    transition: 'border-color 0.14s, box-shadow 0.14s'
  },

  '.servers-field input:hover, .servers-field select:hover, .servers-user-row input:hover, .servers-cors-row input:hover': {
    borderColor: 'var(--border-strong)'
  },

  '.servers-field input:focus, .servers-field select:focus, .servers-user-row input:focus, .servers-cors-row input:focus': {
    borderColor: 'var(--accent)',
    boxShadow: '0 0 0 3px color-mix(in srgb, var(--accent) 14%, transparent)'
  },

  '.servers-field-hint': {
    color: 'var(--text-faint)',
    fontSize: '10px',
    fontWeight: 400,
    lineHeight: 1.5
  },

  '.servers-spec-section': {
    padding: '14px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '9px',
    backgroundColor: 'var(--bg-app)'
  },

  '.servers-spec-heading': {
    marginBottom: '12px'
  },

  '.servers-spec-heading strong': {
    color: 'var(--text-primary)',
    fontSize: '11.5px',
    fontWeight: 650,
    letterSpacing: '0.005em'
  },

  '.servers-spec-heading p': {
    margin: '3px 0 0',
    color: 'var(--text-faint)',
    fontSize: '10px',
    lineHeight: 1.5
  },

  '.servers-spec-grid': {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: '10px'
  },

  '.servers-spec-storage': {
    gridColumn: '1 / -1'
  },

  '.servers-spec-loading': {
    padding: '12px',
    border: '1px dashed var(--border-subtle)',
    borderRadius: '8px',
    color: 'var(--text-faint)',
    fontSize: '10px'
  },

  '.servers-domain-section': {
    padding: '14px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '9px',
    backgroundColor: 'var(--bg-app)'
  },

  '.servers-domain-section.empty': {
    borderStyle: 'dashed'
  },

  '.servers-domain-section.empty strong, .servers-domain-heading strong': {
    color: 'var(--text-primary)',
    fontSize: '12px',
    fontWeight: 650,
    letterSpacing: '-0.005em'
  },

  '.servers-domain-section.empty p, .servers-domain-heading p': {
    margin: '4px 0 0',
    color: 'var(--text-muted)',
    fontSize: '10.5px',
    lineHeight: 1.55
  },

  '.servers-domain-default': {
    marginTop: '12px',
    padding: '11px 12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '10px',
    border: '1px solid color-mix(in srgb, var(--accent) 26%, var(--border-subtle))',
    borderRadius: '8px',
    backgroundColor: 'color-mix(in srgb, var(--accent) 7%, var(--bg-panel))'
  },

  '.servers-domain-default > div': {
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '3px'
  },

  '.servers-domain-default strong': {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    color: 'var(--text-primary)',
    fontSize: '12px',
    fontWeight: 600
  },

  '.servers-domain-kicker': {
    color: 'var(--accent)',
    fontSize: '8.5px',
    fontWeight: 700,
    letterSpacing: '0.08em',
    textTransform: 'uppercase'
  },

  '.servers-domain-label': {
    flexShrink: 0,
    color: 'var(--text-muted)',
    fontSize: '9.5px'
  },

  '.servers-domain-options': {
    marginTop: '10px',
    display: 'flex',
    flexDirection: 'column',
    gap: '7px'
  },

  '.servers-domain-option': {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '9px 10px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '8px',
    cursor: 'pointer',
    backgroundColor: 'var(--bg-panel)',
    transition: 'border-color 0.14s, background-color 0.14s'
  },

  '.servers-domain-option:hover': {
    borderColor: 'var(--border-strong)'
  },

  '.servers-domain-option.selected': {
    borderColor: 'color-mix(in srgb, var(--accent) 50%, var(--border-subtle))',
    backgroundColor: 'color-mix(in srgb, var(--accent) 7%, var(--bg-panel))',
    boxShadow: 'inset 0 0 0 1px color-mix(in srgb, var(--accent) 25%, transparent)'
  },

  '.servers-domain-option input': {
    width: '15px',
    height: '15px',
    margin: 0,
    accentColor: 'var(--accent)'
  },

  '.servers-domain-option-copy': {
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '2px'
  },

  '.servers-domain-option-copy strong': {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    color: 'var(--text-primary)',
    fontSize: '11.5px',
    fontWeight: 600
  },

  '.servers-domain-option-copy span, .servers-domain-empty-hint, .servers-domain-loading': {
    color: 'var(--text-faint)',
    fontSize: '9.5px'
  },

  '.servers-domain-empty-hint': {
    margin: '10px 0 0',
    lineHeight: 1.55
  },

  '.servers-domain-loading': {
    padding: '14px',
    border: '1px dashed var(--border-subtle)',
    borderRadius: '9px'
  },

  '.servers-auth-note': {
    padding: '13px',
    border: '1px solid color-mix(in srgb, #b06b00 30%, var(--border-subtle))',
    borderRadius: '9px',
    backgroundColor: 'color-mix(in srgb, #b06b00 8%, var(--bg-panel))'
  },

  '.servers-auth-note strong': {
    color: 'var(--text-primary)',
    fontSize: '12px',
    fontWeight: 650
  },

  '.servers-auth-note p': {
    margin: '4px 0 0',
    color: 'var(--text-muted)',
    fontSize: '11px',
    lineHeight: 1.55
  },

  '.servers-users-section': {
    padding: '14px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '9px',
    backgroundColor: 'var(--bg-app)'
  },

  '.servers-users-header': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '10px',
    marginBottom: '12px'
  },

  '.servers-users-header strong': {
    color: 'var(--text-primary)',
    fontSize: '12px',
    fontWeight: 650,
    letterSpacing: '-0.005em'
  },

  '.servers-users-header p': {
    margin: '3px 0 0',
    color: 'var(--text-faint)',
    fontSize: '10px',
    lineHeight: 1.5
  },

  '.servers-users-list': {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },

  '.servers-user-row': {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr) 32px',
    gap: '7px'
  },

  '.servers-user-remove': {
    width: '32px',
    height: '38px',
    padding: 0,
    border: '1px solid var(--border-subtle)',
    borderRadius: '8px',
    display: 'grid',
    placeItems: 'center',
    color: 'var(--danger)',
    backgroundColor: 'transparent',
    cursor: 'pointer',
    transition: 'background-color 0.14s, border-color 0.14s, color 0.14s'
  },

  '.servers-user-remove:hover': {
    backgroundColor: 'color-mix(in srgb, var(--danger) 8%, transparent)',
    borderColor: 'color-mix(in srgb, var(--danger) 35%, var(--border-subtle))'
  },

  '.servers-cors-section': {
    padding: '14px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '9px',
    backgroundColor: 'var(--bg-app)'
  },

  '.servers-cors-header': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '10px',
    marginBottom: '12px'
  },

  '.servers-cors-header strong': {
    color: 'var(--text-primary)',
    fontSize: '12px',
    fontWeight: 650,
    letterSpacing: '-0.005em'
  },

  '.servers-cors-header p': {
    margin: '3px 0 0',
    color: 'var(--text-faint)',
    fontSize: '10px',
    lineHeight: 1.5
  },

  '.servers-cors-list': {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },

  '.servers-cors-row': {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr) 32px',
    gap: '7px'
  },

  '.servers-card-cors': {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '8px',
    padding: '12px 16px',
    margin: '10px 0px',
    borderTop: '1px solid var(--border-subtle)',
    backgroundColor: 'var(--bg-app)'
  },

  '.servers-card-cors-label': {
    flexShrink: 0,
    fontSize: '10px',
    fontWeight: 600,
    letterSpacing: '0.05em',
    textTransform: 'uppercase',
    color: 'var(--text-faint)'
  },

  '.servers-card-cors-origins': {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '6px',
    minWidth: 0
  },

  '.servers-card-cors-chip': {
    display: 'inline-flex',
    alignItems: 'center',
    maxWidth: '320px',
    padding: '3px 9px',
    border: '1px solid color-mix(in srgb, var(--accent) 22%, var(--border-subtle))',
    borderRadius: '999px',
    backgroundColor: 'color-mix(in srgb, var(--accent) 8%, transparent)',
    color: 'var(--text-primary)',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSize: '11px',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },

  '.servers-card-cors-more': {
    fontSize: '10px',
    color: 'var(--text-muted)',
    cursor: 'help'
  },

  '.servers-card-cors.empty': {
    backgroundColor: 'color-mix(in srgb, var(--danger) 5%, transparent)'
  },

  '.servers-card-cors-empty': {
    fontSize: '11px',
    color: 'var(--danger)',
    fontWeight: 500
  },

  '.servers-form-error': {
    margin: 0,
    padding: '10px 12px',
    borderRadius: '8px',
    color: 'var(--danger)',
    backgroundColor: 'color-mix(in srgb, var(--danger) 9%, transparent)',
    fontSize: '11px',
    lineHeight: 1.55,
    border: '1px solid color-mix(in srgb, var(--danger) 22%, transparent)'
  },

  '.servers-loading, .servers-empty-state, .servers-error-state': {
    minHeight: '310px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    padding: '24px',
    textAlign: 'center',
    color: 'var(--text-muted)',
    fontSize: '12px'
  },

  '.servers-empty-state strong, .servers-error-state strong': {
    color: 'var(--text-primary)',
    fontSize: '14px'
  },

  '.servers-empty-state p, .servers-error-state p': {
    maxWidth: '390px',
    margin: 0,
    color: 'var(--text-muted)',
    lineHeight: 1.55
  },

  '.servers-empty-icon': {
    width: '52px',
    height: '52px',
    display: 'grid',
    placeItems: 'center',
    borderRadius: '14px',
    color: 'var(--text-muted)',
    backgroundColor: 'var(--bg-hover)'
  },

  '.servers-spinner': {
    width: '20px',
    height: '20px',
    border: '2px solid var(--border-subtle)',
    borderTopColor: 'var(--accent)',
    borderRadius: '50%',
    animation: 'settings-spin 0.8s linear infinite'
  },

  // Settings page
  '.page-settings': {
    padding: '32px'
  },

  '.settings-layout': {
    width: '100%',
    maxWidth: '1080px',
    minHeight: '520px',
    margin: '0 auto',
    display: 'grid',
    gridTemplateColumns: 'minmax(200px, 240px) minmax(0, 1fr)',
    gap: '24px',
    alignItems: 'start'
  },

  '.settings-sidebar': {
    position: 'sticky',
    top: '0',
    padding: '22px 14px 14px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '12px',
    backgroundColor: 'var(--bg-panel)',
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.04)'
  },

  '.settings-sidebar-heading': {
    padding: '0 8px 20px',
    marginBottom: '8px',
    borderBottom: '1px solid var(--border-subtle)'
  },

  '.settings-sidebar .page-title': {
    marginBottom: '5px',
    fontSize: '22px'
  },

  '.settings-sidebar-subtitle': {
    margin: 0,
    color: 'var(--text-muted)',
    fontSize: '12px',
    lineHeight: 1.55
  },

  '.settings-nav': {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },

  '.settings-nav-item': {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    gap: '11px',
    padding: '10px 11px',
    border: '1px solid transparent',
    borderRadius: '8px',
    backgroundColor: 'transparent',
    color: 'var(--text-muted)',
    textAlign: 'left' as const,
    cursor: 'pointer',
    transition: 'background-color 0.15s, border-color 0.15s, color 0.15s'
  },

  '.settings-nav-item:hover': {
    backgroundColor: 'var(--bg-hover)',
    color: 'var(--text-primary)'
  },

  '.settings-nav-item.active': {
    borderColor: 'color-mix(in srgb, var(--accent) 28%, var(--border-subtle))',
    backgroundColor: 'color-mix(in srgb, var(--accent) 11%, var(--bg-panel))',
    color: 'var(--accent)'
  },

  '.settings-nav-icon': {
    width: '30px',
    height: '30px',
    flex: '0 0 30px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '7px',
    backgroundColor: 'var(--bg-hover)'
  },

  '.settings-nav-item.active .settings-nav-icon': {
    backgroundColor: 'color-mix(in srgb, var(--accent) 17%, var(--bg-panel))'
  },

  '.settings-nav-copy': {
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '1px'
  },

  '.settings-nav-label': {
    color: 'var(--text-primary)',
    fontSize: '13px',
    fontWeight: 600
  },

  '.settings-nav-description': {
    color: 'var(--text-muted)',
    fontSize: '11px',
    whiteSpace: 'nowrap'
  },

  '.settings-content': {
    minWidth: 0
  },

  '.settings-panel': {
    padding: '28px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '12px',
    backgroundColor: 'var(--bg-panel)',
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.04)'
  },

  '.settings-panel-header': {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    paddingBottom: '22px',
    marginBottom: '22px',
    borderBottom: '1px solid var(--border-subtle)'
  },

  '.settings-panel-icon': {
    width: '40px',
    height: '40px',
    flex: '0 0 40px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '10px',
    backgroundColor: 'color-mix(in srgb, var(--accent) 13%, var(--bg-panel))',
    color: 'var(--accent)'
  },

  '.settings-panel-title': {
    margin: 0,
    color: 'var(--text-primary)',
    fontSize: '18px',
    fontWeight: 600
  },

  '.settings-panel-description': {
    margin: '2px 0 0',
    color: 'var(--text-muted)',
    fontSize: '12px'
  },

  '.settings-section': {
    padding: '20px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '9px',
    backgroundColor: 'var(--bg-app)'
  },

  '.settings-row': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '16px'
  },

  '.settings-row-text': {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px'
  },

  '.settings-row-label': {
    fontSize: '14px',
    color: 'var(--text-primary)',
    fontWeight: 500
  },

  '.settings-row-hint': {
    fontSize: '12px',
    color: 'var(--text-muted)',
    lineHeight: 1.5
  },

  '.settings-theme-btn': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px',
    backgroundColor: 'var(--bg-hover)',
    color: 'var(--text-primary)',
    fontSize: '13px',
    cursor: 'pointer'
  },

  '.settings-theme-btn:hover': {
    borderColor: 'var(--accent)'
  },

  '.settings-about-text': {
    margin: '2px 0 0',
    fontSize: '14px',
    color: 'var(--text-muted)',
    lineHeight: 1.6
  },

  '.settings-about-card': {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },

  '.settings-about-brand': {
    display: 'flex',
    alignItems: 'center',
    gap: '13px'
  },

  '.settings-about-logo': {
    width: '44px',
    height: '44px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '11px',
    backgroundColor: 'var(--accent)',
    color: 'var(--text-on-accent)',
    fontSize: '21px',
    fontWeight: 700
  },

  '.settings-about-name': {
    color: 'var(--text-primary)',
    fontSize: '16px',
    fontWeight: 600
  },

  '.settings-about-details': {
    display: 'flex',
    flexDirection: 'column',
    borderTop: '1px solid var(--border-subtle)'
  },

  '.settings-about-detail': {
    display: 'flex',
    justifyContent: 'space-between',
    gap: '16px',
    padding: '12px 0',
    borderBottom: '1px solid var(--border-subtle)',
    color: 'var(--text-muted)',
    fontSize: '13px'
  },

  '.settings-about-value': {
    color: 'var(--text-primary)',
    fontWeight: 500
  },

  '.settings-cloudflare-panel': {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },

  '.settings-cloudflare-panel .settings-panel-header': {
    marginBottom: 0
  },

  '.settings-cf-loading': {
    minHeight: '180px',
    display: 'contents',
    // alignItems: 'center',
    // justifyContent: 'center',
    gap: '10px',
    color: 'var(--text-muted)',
    fontSize: '13px'
  },

  '.settings-cf-spinner': {
    width: '16px',
    height: '16px',
    border: '2px solid var(--border-strong)',
    borderTopColor: 'var(--accent)',
    borderRadius: '50%',
    animation: 'settings-spin 0.8s linear infinite'
  },

  '.settings-cf-section': {
    padding: '20px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '10px',
    backgroundColor: 'var(--bg-app)'
  },

  '.settings-cf-section-header': {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: '16px',
    marginBottom: '16px'
  },

  '.settings-cf-section-title': {
    margin: 0,
    color: 'var(--text-primary)',
    fontSize: '15px',
    fontWeight: 600
  },

  '.settings-cf-section-subtitle': {
    margin: '3px 0 0',
    color: 'var(--text-muted)',
    fontSize: '12px',
    lineHeight: 1.5
  },

  '.settings-cf-default': {
    display: 'flex',
    alignItems: 'center',
    gap: '7px',
    marginBottom: '14px',
    padding: '10px 12px',
    border: '1px solid color-mix(in srgb, var(--success) 30%, var(--border-subtle))',
    borderRadius: '8px',
    backgroundColor: 'color-mix(in srgb, var(--success) 8%, var(--bg-panel))',
    color: 'var(--text-muted)',
    fontSize: '12px',
    flexWrap: 'wrap'
  },

  '.settings-cf-default strong': {
    color: 'var(--success)'
  },

  '.settings-cf-empty': {
    minHeight: '110px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    border: '1px dashed var(--border-subtle)',
    borderRadius: '8px',
    color: 'var(--text-faint)'
  },

  '.settings-cf-empty p': {
    margin: 0,
    color: 'var(--text-muted)',
    fontSize: '12px'
  },

  '.settings-cf-account-list': {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },

  '.settings-cf-account': {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: '16px',
    padding: '14px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '8px',
    backgroundColor: 'var(--bg-panel)'
  },

  '.settings-cf-account-info': {
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '7px'
  },

  '.settings-cf-account-title': {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    color: 'var(--text-primary)',
    fontSize: '13px'
  },

  '.settings-cf-status-dot': {
    width: '8px',
    height: '8px',
    flex: '0 0 8px',
    borderRadius: '50%',
    backgroundColor: 'var(--success)',
    boxShadow: '0 0 0 3px color-mix(in srgb, var(--success) 15%, transparent)'
  },

  '.settings-cf-account-meta': {
    display: 'flex',
    alignItems: 'center',
    gap: '6px 12px',
    color: 'var(--text-muted)',
    fontSize: '11px',
    flexWrap: 'wrap'
  },

  '.settings-cf-code': {
    padding: '2px 5px',
    borderRadius: '4px',
    backgroundColor: 'var(--bg-hover)',
    color: 'var(--text-primary)',
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
    fontSize: '11px',
    overflowWrap: 'anywhere'
  },

  '.settings-cf-account-actions': {
    flex: '0 0 auto'
  },

  '.settings-cf-button-row': {
    display: 'flex',
    alignItems: 'center',
    gap: '7px'
  },

  '.settings-cf-primary-btn, .settings-cf-secondary-btn, .settings-cf-danger-btn': {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '31px',
    padding: '6px 11px',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'filter 0.15s, border-color 0.15s, background-color 0.15s'
  },

  '.settings-cf-primary-btn': {
    border: '1px solid var(--accent)',
    backgroundColor: 'var(--accent)',
    color: 'var(--text-on-accent)'
  },

  '.settings-cf-secondary-btn': {
    border: '1px solid var(--border-subtle)',
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--text-primary)'
  },

  '.settings-cf-danger-btn': {
    border: '1px solid color-mix(in srgb, var(--danger) 55%, var(--border-subtle))',
    backgroundColor: 'color-mix(in srgb, var(--danger) 8%, var(--bg-panel))',
    color: 'var(--danger)'
  },

  '.settings-cf-primary-btn:hover:not(:disabled), .settings-cf-secondary-btn:hover:not(:disabled), .settings-cf-danger-btn:hover:not(:disabled)': {
    filter: 'brightness(1.08)'
  },

  '.settings-cf-primary-btn:disabled, .settings-cf-secondary-btn:disabled, .settings-cf-danger-btn:disabled': {
    opacity: 0.48,
    cursor: 'default'
  },

  '.settings-cf-form': {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px'
  },

  '.settings-cf-form .settings-cf-section-header': {
    marginBottom: 0
  },

  '.settings-cf-help': {
    margin: 0,
    padding: '10px 12px',
    borderLeft: '3px solid var(--accent)',
    backgroundColor: 'color-mix(in srgb, var(--accent) 7%, var(--bg-panel))',
    color: 'var(--text-muted)',
    fontSize: '11px',
    lineHeight: 1.6
  },

  '.settings-cf-help a': {
    color: 'var(--accent)',
    textDecoration: 'none'
  },

  '.settings-cf-form-grid': {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: '12px'
  },

  '.settings-cf-field': {
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    color: 'var(--text-primary)',
    fontSize: '12px',
    fontWeight: 500
  },

  '.settings-cf-field-wide': {
    gridColumn: '1 / -1'
  },

  '.settings-cf-field input': {
    width: '100%',
    minWidth: 0,
    boxSizing: 'border-box',
    padding: '9px 10px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px',
    outline: 'none',
    backgroundColor: 'var(--bg-input)',
    color: 'var(--text-primary)',
    fontSize: '12px'
  },

  '.settings-cf-field input:focus': {
    borderColor: 'var(--accent)',
    boxShadow: '0 0 0 2px color-mix(in srgb, var(--accent) 16%, transparent)'
  },

  '.settings-cf-field-hint': {
    color: 'var(--text-faint)',
    fontSize: '10px',
    fontWeight: 400
  },

  '.settings-cf-toggle': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    alignSelf: 'flex-start',
    color: 'var(--text-primary)',
    fontSize: '12px',
    cursor: 'pointer'
  },

  '.settings-cf-toggle input': {
    accentColor: 'var(--accent)'
  },

  '.settings-cf-adopt': {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    padding: '14px',
    border: '1px dashed var(--border-strong)',
    borderRadius: '8px',
    backgroundColor: 'var(--bg-panel)'
  },

  '.settings-cf-rotate-row': {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    color: 'var(--text-muted)',
    fontSize: '10px',
    flexWrap: 'wrap'
  },

  '.settings-cf-submit': {
    alignSelf: 'flex-start',
    minWidth: '104px'
  },

  '.settings-cf-form-error, .settings-cf-success': {
    margin: 0,
    padding: '9px 11px',
    borderRadius: '6px',
    fontSize: '11px',
    lineHeight: 1.5
  },

  '.settings-cf-form-error': {
    border: '1px solid color-mix(in srgb, var(--danger) 35%, var(--border-subtle))',
    backgroundColor: 'color-mix(in srgb, var(--danger) 8%, var(--bg-panel))',
    color: 'var(--danger)'
  },

  '.settings-cf-success': {
    border: '1px solid color-mix(in srgb, var(--success) 35%, var(--border-subtle))',
    backgroundColor: 'color-mix(in srgb, var(--success) 8%, var(--bg-panel))',
    color: 'var(--success)'
  },

  '.settings-cf-error-card': {
    padding: '18px',
    border: '1px solid color-mix(in srgb, var(--danger) 35%, var(--border-subtle))',
    borderRadius: '8px',
    backgroundColor: 'color-mix(in srgb, var(--danger) 7%, var(--bg-app))',
    color: 'var(--danger)',
    fontSize: '12px'
  },

  '.settings-cf-error-card p': {
    margin: '0 0 12px'
  },

  '.settings-cf-edit-grid': {
    flex: 1,
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(160px, 1fr))',
    gap: '10px'
  },

  '.middleware-workspace': {
    flex: 1,
    display: 'flex',
    minHeight: 0,
    overflow: 'hidden'
  },

  '.middleware-sidebar': {
    flex: '0 0 260px',
    borderRight: '1px solid var(--border-subtle)'
  },

  '.middleware-content': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    minHeight: 0,
    overflow: 'hidden'
  },

  '.middleware-tree': {
    flex: 1,
    overflowY: 'auto',
    padding: '8px'
  },

  '.middleware-list': {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },

  '.middleware-item-wrapper': {
    listStyle: 'none'
  },

  '.middleware-item': {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 10px',
    borderRadius: '6px',
    cursor: 'pointer',
    border: '1px solid transparent',
    transition: 'background-color 0.15s, border-color 0.15s'
  },

  '.middleware-item:hover': {
    backgroundColor: 'var(--bg-hover)'
  },

  '.middleware-item.active': {
    backgroundColor: 'var(--bg-active)',
    borderColor: 'var(--accent)'
  },

  '.middleware-info': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    minWidth: 0
  },

  '.middleware-name': {
    fontSize: '13px',
    fontWeight: 500,
    color: 'var(--text-primary)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },

  '.middleware-desc': {
    fontSize: '12px',
    color: 'var(--text-secondary)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },

  '.middleware-name-muted': {
    fontSize: '11px',
    color: 'var(--text-tertiary)'
  },

  '.middleware-actions': {
    display: 'flex',
    gap: '4px',
    opacity: 0,
    transition: 'opacity 0.15s'
  },

  '.middleware-item:hover .middleware-actions': {
    opacity: 1
  },

  '.middleware-actions button': {
    background: 'transparent',
    border: 'none',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    padding: '4px',
    borderRadius: '4px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },

  '.middleware-actions button:hover': {
    backgroundColor: 'var(--bg-hover)',
    color: 'var(--text-primary)'
  },

  '.middleware-tree-empty': {
    padding: '24px 12px',
    textAlign: 'center'
  },

  '.middleware-tree-empty-text': {
    fontSize: '12px',
    color: 'var(--text-tertiary)',
    display: 'block'
  },

  '.middleware-editor': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    padding: '24px',
    gap: '16px',
    overflow: 'hidden',
    minHeight: 0
  },

  '.middleware-editor-empty': {
    alignItems: 'center',
    justifyContent: 'center'
  },

  '.middleware-empty-state': {
    textAlign: 'center',
    color: 'var(--text-secondary)'
  },

  '.middleware-editor-header': {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '16px',
    flexWrap: 'wrap'
  },

  '.middleware-editor-title-row': {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    flexWrap: 'wrap'
  },

  '.middleware-editor-title': {
    margin: 0
  },

  '.middleware-editor-desc': {
    fontSize: '13px',
    color: 'var(--text-secondary)'
  },

  '.middleware-editor-actions': {
    display: 'flex',
    gap: '8px'
  },

  '.middleware-editor-description-row': {
    flex: '0 0 auto'
  },

  '.middleware-editor-code-field': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    minHeight: 0
  },

  '.middleware-inline-editor-host': {
    flex: 1,
    minHeight: '320px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px',
    overflow: 'hidden',
    backgroundColor: 'var(--bg-panel)'
  },

  '.middleware-chain': {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
    alignItems: 'center',
    padding: '8px',
    border: '1px dashed var(--border-subtle)',
    borderRadius: '6px',
    backgroundColor: 'var(--bg-panel)'
  },

  '.chain-item': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '4px 8px',
    backgroundColor: 'var(--bg-active)',
    border: '1px solid var(--accent)',
    borderRadius: '4px',
    fontSize: '12px',
    color: 'var(--text-primary)'
  },

  '.chain-item-missing': {
    backgroundColor: 'var(--bg-danger-soft, rgba(255, 0, 0, 0.08))',
    borderColor: 'var(--danger, #d33)',
    color: 'var(--danger, #d33)'
  },

  '.chain-item-index': {
    fontSize: '10px',
    color: 'var(--text-tertiary)',
    fontWeight: 600
  },

  '.chain-item-name': {
    fontWeight: 500
  },

  '.chain-item-remove': {
    background: 'transparent',
    border: 'none',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    padding: 0,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    lineHeight: 0
  },

  '.chain-item-remove:hover': {
    color: 'var(--danger, #d33)'
  },

  '.chain-add': {
    display: 'inline-flex',
    alignItems: 'center'
  },

  '.chain-add-empty': {
    fontSize: '12px',
    color: 'var(--text-tertiary)',
    fontStyle: 'italic'
  },

  '.chain-add-select': {
    padding: '4px 8px',
    backgroundColor: 'var(--bg-input)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    fontSize: '12px',
    cursor: 'pointer'
  },

  '.api-params': {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },

  '.api-params-tabs': {
    alignSelf: 'flex-start'
  },

  '.api-params-empty': {
    padding: '12px',
    border: '1px dashed var(--border-subtle)',
    borderRadius: '6px',
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--text-tertiary)',
    fontSize: '0.85rem',
    fontStyle: 'italic'
  },

  '.api-params-table': {
    display: 'flex',
    flexDirection: 'column',
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px',
    overflow: 'hidden',
    backgroundColor: 'var(--bg-panel)'
  },

  '.api-params-row': {
    display: 'grid',
    gridTemplateColumns: 'minmax(120px, 1fr) minmax(110px, 0.8fr) 80px minmax(120px, 1.2fr) 32px',
    alignItems: 'center',
    gap: '8px',
    padding: '6px 8px',
    borderBottom: '1px solid var(--border-subtle)'
  },

  '.api-params-row:last-child': {
    borderBottom: 'none'
  },

  '.api-params-header': {
    backgroundColor: 'var(--bg-active)',
    fontSize: '0.7rem',
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.4px',
    fontWeight: 600
  },

  '.api-params-header .api-params-cell': {
    padding: '2px 4px'
  },

  '.api-params-cell': {
    minWidth: 0
  },

  '.api-params-cell input, .api-params-cell select': {
    width: '100%',
    padding: '4px 6px',
    fontSize: '0.85rem'
  },

  '.api-params-checkbox': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },

  '.api-params-checkbox input': {
    width: 'auto'
  },

  '.api-params-remove': {
    background: 'transparent',
    border: 'none',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    padding: 0,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    lineHeight: 0
  },

  '.api-params-remove:hover': {
    color: 'var(--danger, #d33)'
  },

  '.api-btn-ghost': {
    alignSelf: 'flex-start',
    backgroundColor: 'transparent',
    borderColor: 'var(--border-subtle)',
    color: 'var(--text-secondary)',
    borderStyle: 'dashed'
  },

  '.api-btn-ghost:hover': {
    color: 'var(--text-primary)',
    backgroundColor: 'var(--bg-hover)'
  },

  // ===== Packages view =====
  '.package-item': {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '6px 8px',
    borderRadius: '4px',
    cursor: 'pointer',
    userSelect: 'none',
    color: 'var(--text-primary)',
    borderLeft: '2px solid transparent',
    transition: 'background-color 0.15s, border-color 0.15s'
  },

  '.package-item:hover': {
    backgroundColor: 'var(--bg-hover)'
  },

  '.package-item.active': {
    backgroundColor: 'var(--bg-panel-inset)',
    borderLeftColor: 'var(--accent)'
  },

  '.package-item-icon': {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--text-muted)',
    flexShrink: 0
  },

  '.package-item.active .package-item-icon': {
    color: 'var(--accent)'
  },

  '.package-item-name': {
    flex: 1,
    fontSize: '13px',
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
    color: 'var(--text-primary)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    minWidth: 0
  },

  '.package-item-version': {
    fontSize: '10px',
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
    color: 'var(--text-muted)',
    backgroundColor: 'var(--bg-badge)',
    padding: '1px 6px',
    borderRadius: '8px',
    border: '1px solid var(--border-subtle)',
    flexShrink: 0
  },

  '.package-item-actions': {
    display: 'flex',
    gap: '2px',
    opacity: 0,
    transition: 'opacity 0.15s',
    flexShrink: 0
  },

  '.package-item:hover .package-item-actions, .package-item.active .package-item-actions': {
    opacity: 1
  },

  '.package-item-actions button': {
    padding: '4px',
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    color: 'var(--text-muted)',
    borderRadius: '3px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'color 0.15s, background-color 0.15s'
  },

  '.package-item-actions button:hover': {
    color: 'var(--danger)',
    backgroundColor: 'rgba(244, 67, 54, 0.1)'
  },

  '.package-item-actions button:disabled': {
    opacity: 0.4,
    cursor: 'not-allowed'
  },

  '.package-detail': {
    flex: 1,
    overflow: 'auto',
    backgroundColor: 'var(--bg-app)',
    color: 'var(--text-primary)'
  },

  '.package-detail-empty': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '64px 32px',
    textAlign: 'center',
    backgroundColor: 'var(--bg-app)',
    color: 'var(--text-primary)'
  },

  '.package-detail-empty-icon': {
    width: '64px',
    height: '64px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--text-faint)',
    backgroundColor: 'var(--bg-panel)',
    border: '1px dashed var(--border-strong)',
    borderRadius: '12px',
    marginBottom: '20px'
  },

  '.package-detail-empty-title': {
    fontSize: '16px',
    fontWeight: 600,
    color: 'var(--text-primary)',
    marginBottom: '6px'
  },

  '.package-detail-empty-hint': {
    fontSize: '13px',
    color: 'var(--text-muted)',
    maxWidth: '320px',
    lineHeight: 1.6
  },

  '.package-detail-card': {
    padding: '32px',
    maxWidth: '880px',
    margin: '0 auto'
  },

  '.package-detail-header': {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '16px',
    paddingBottom: '20px',
    marginBottom: '20px',
    borderBottom: '1px solid var(--border-subtle)'
  },

  '.package-detail-icon': {
    width: '56px',
    height: '56px',
    flexShrink: 0,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--accent)',
    backgroundColor: 'rgba(0, 122, 204, 0.1)',
    border: '1px solid rgba(0, 122, 204, 0.25)',
    borderRadius: '12px'
  },

  '.package-detail-title-block': {
    flex: 1,
    minWidth: 0
  },

  '.package-detail-name-row': {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '8px',
    flexWrap: 'wrap'
  },

  '.package-detail-name': {
    fontSize: '22px',
    fontWeight: 600,
    color: 'var(--text-primary)',
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
    lineHeight: 1.2,
    wordBreak: 'break-all'
  },

  '.package-version-chip': {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '3px 10px',
    backgroundColor: 'var(--bg-badge)',
    color: 'var(--success)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '12px',
    fontSize: '12px',
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
    fontWeight: 500
  },

  '.package-scope-badge': {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '3px 10px',
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
    color: '#818cf8',
    border: '1px solid rgba(99, 102, 241, 0.25)',
    borderRadius: '12px',
    fontSize: '11px',
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
    fontWeight: 600,
    letterSpacing: '0.02em'
  },

  '.package-detail-meta': {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    fontSize: '12px',
    color: 'var(--text-muted)'
  },

  '.package-detail-meta-item': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px'
  },

  '.package-detail-meta-icon': {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--text-faint)'
  },

  '.package-detail-meta-icon.ok': {
    color: 'var(--success)'
  },

  '.package-detail-meta-icon.muted': {
    color: 'var(--text-faint)'
  },

  '.package-detail-actions': {
    display: 'flex',
    gap: '8px',
    flexShrink: 0
  },

  '.package-detail-action-btn': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px',
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--text-primary)',
    fontSize: '12px',
    cursor: 'pointer',
    transition: 'background-color 0.15s, border-color 0.15s, color 0.15s'
  },

  '.package-detail-action-btn:hover:not(:disabled)': {
    backgroundColor: 'var(--bg-hover)',
    borderColor: 'var(--border-strong)'
  },

  '.package-detail-action-btn.danger': {
    color: 'var(--danger)',
    borderColor: 'rgba(244, 67, 54, 0.4)'
  },

  '.package-detail-action-btn.danger:hover:not(:disabled)': {
    backgroundColor: 'rgba(244, 67, 54, 0.08)',
    borderColor: 'var(--danger)'
  },

  '.package-detail-action-btn:disabled': {
    opacity: 0.5,
    cursor: 'not-allowed'
  },

  '.package-detail-section': {
    marginBottom: '24px'
  },

  '.package-detail-section:last-child': {
    marginBottom: 0
  },

  '.package-detail-section-title': {
    fontSize: '11px',
    fontWeight: 600,
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    marginBottom: '10px',
    display: 'flex',
    alignItems: 'center',
    gap: '6px'
  },

  '.package-detail-section-count': {
    color: 'var(--text-faint)',
    fontWeight: 500
  },

  '.package-detail-default-row': {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '10px 14px',
    backgroundColor: 'var(--bg-panel)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px',
    fontSize: '13px'
  },

  '.package-detail-default-icon': {
    width: '20px',
    height: '20px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '50%',
    flexShrink: 0
  },

  '.package-detail-default-icon.yes': {
    backgroundColor: 'rgba(76, 175, 80, 0.15)',
    color: 'var(--success)'
  },

  '.package-detail-default-icon.no': {
    backgroundColor: 'rgba(255, 152, 0, 0.15)',
    color: 'var(--warning)'
  },

  '.package-detail-default-text': {
    color: 'var(--text-primary)'
  },

  '.package-detail-default-hint': {
    marginLeft: 'auto',
    fontSize: '11px',
    color: 'var(--text-muted)',
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace'
  },

  '.package-export-grid': {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
    gap: '6px'
  },

  '.package-export-chip': {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 10px',
    backgroundColor: 'var(--bg-panel)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    fontSize: '12px',
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
    color: 'var(--text-primary)',
    transition: 'background-color 0.15s, border-color 0.15s'
  },

  '.package-export-chip:hover': {
    backgroundColor: 'var(--bg-hover)',
    borderColor: 'var(--border-strong)'
  },

  '.package-export-chip-icon': {
    color: 'var(--accent)',
    flexShrink: 0
  },

  '.package-export-chip-name': {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    minWidth: 0
  },

  '.package-export-empty': {
    padding: '16px',
    backgroundColor: 'var(--bg-panel)',
    border: '1px dashed var(--border-subtle)',
    borderRadius: '6px',
    color: 'var(--text-muted)',
    fontSize: '13px',
    textAlign: 'center',
    fontStyle: 'italic'
  },

  '.package-detail-working': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '3px 10px',
    backgroundColor: 'rgba(0, 122, 204, 0.1)',
    color: 'var(--accent)',
    borderRadius: '12px',
    fontSize: '11px',
    fontWeight: 500
  },

  '.package-detail-working-dot': {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: 'var(--accent)',
    animation: 'package-pulse 1.2s ease-in-out infinite'
  },

  '.package-tree-empty': {
    padding: '24px 12px',
    textAlign: 'center'
  },

  '.package-tree-empty-text': {
    fontSize: '12px',
    color: 'var(--text-faint)',
    fontStyle: 'italic'
  },


  // ===== Two-Factor Authentication =====
  '.two-factor-overlay': {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1200,
    padding: '24px'
  },

  '.two-factor-card': {
    backgroundColor: 'var(--bg-panel)',
    borderRadius: '12px',
    border: '1px solid var(--border-subtle)',
    boxShadow: 'var(--shadow-modal)',
    padding: '32px',
    width: '100%',
    maxWidth: '420px'
  },

  '.two-factor-icon': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '48px',
    height: '48px',
    borderRadius: '12px',
    backgroundColor: 'color-mix(in srgb, #4f93ff 18%, transparent)',
    color: '#4f93ff',
    marginBottom: '16px'
  },

  '.two-factor-title': {
    fontSize: '22px',
    fontWeight: 650,
    margin: 0,
    marginBottom: '8px'
  },

  '.two-factor-subtitle': {
    margin: 0,
    marginBottom: '24px',
    color: 'var(--text-muted, rgba(255, 255, 255, 0.65))',
    fontSize: '14px',
    lineHeight: 1.5
  },

  '.two-factor-account': {
    color: 'var(--text, #fff)',
    fontWeight: 600
  },

  '.two-factor-form': {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },

  '.two-factor-field': {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },

  '.two-factor-label': {
    fontSize: '12px',
    color: 'var(--text-muted, rgba(255, 255, 255, 0.65))',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    fontWeight: 600
  },

  '.two-factor-code-input': {
    width: '100%',
    padding: '12px 14px',
    borderRadius: '8px',
    border: '1px solid var(--border-subtle)',
    backgroundColor: 'var(--bg-panel-inset)',
    color: 'var(--text, #fff)',
    fontSize: '22px',
    letterSpacing: '0.45em',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    textAlign: 'center',
    outline: 'none'
  },

  '.two-factor-code-input:focus': {
    borderColor: '#4f93ff',
    boxShadow: '0 0 0 3px color-mix(in srgb, #4f93ff 25%, transparent)'
  },

  '.two-factor-backup-input': {
    width: '100%',
    padding: '12px 14px',
    borderRadius: '8px',
    border: '1px solid var(--border-subtle)',
    backgroundColor: 'var(--bg-panel-inset)',
    color: 'var(--text, #fff)',
    fontSize: '16px',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    textAlign: 'center',
    letterSpacing: '0.16em',
    outline: 'none'
  },

  '.two-factor-backup-input:focus': {
    borderColor: '#4f93ff',
    boxShadow: '0 0 0 3px color-mix(in srgb, #4f93ff 25%, transparent)'
  },

  '.two-factor-error': {
    margin: 0,
    padding: '10px 12px',
    borderRadius: '8px',
    backgroundColor: 'color-mix(in srgb, #ff5d5d 14%, transparent)',
    color: '#ff8a8a',
    fontSize: '13px',
    border: '1px solid color-mix(in srgb, #ff5d5d 30%, transparent)'
  },

  '.two-factor-primary-btn': {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    width: '100%',
    padding: '12px 16px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#4f93ff',
    color: '#fff',
    fontSize: '14px',
    fontWeight: 600,
    cursor: 'pointer'
  },

  '.two-factor-primary-btn:hover:not(:disabled)': {
    backgroundColor: '#3d82ee'
  },

  '.two-factor-primary-btn:disabled': {
    opacity: 0.55,
    cursor: 'not-allowed'
  },

  '.two-factor-footer': {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    marginTop: '20px',
    fontSize: '13px'
  },

  '.two-factor-link-btn': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 10px',
    background: 'none',
    border: 'none',
    color: 'var(--text-muted, rgba(255, 255, 255, 0.7))',
    fontSize: '13px',
    cursor: 'pointer',
    borderRadius: '6px'
  },

  '.two-factor-link-btn:hover:not(:disabled)': {
    color: 'var(--text, #fff)',
    backgroundColor: 'var(--bg-hover, #2a2a2a)'
  },

  '.two-factor-link-btn:disabled': {
    opacity: 0.5,
    cursor: 'not-allowed'
  },

  '.two-factor-footer-divider': {
    color: 'var(--text-muted, rgba(255, 255, 255, 0.4))'
  },

  // Settings: Security panel
  '.settings-security-panel': {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },

  '.settings-security-section': {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },

  '.two-factor-status-card': {
    display: 'flex',
    gap: '18px',
    padding: '20px',
    borderRadius: '12px',
    backgroundColor: 'var(--bg-panel-inset, #2a2a2a)',
    border: '1px solid var(--border-subtle)',
    alignItems: 'flex-start'
  },

  '.two-factor-status-icon': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '44px',
    height: '44px',
    borderRadius: '10px',
    flexShrink: 0
  },

  '.two-factor-status-icon.enabled': {
    backgroundColor: 'color-mix(in srgb, #16853f 22%, transparent)',
    color: '#41d67a'
  },

  '.two-factor-status-icon.disabled': {
    backgroundColor: 'color-mix(in srgb, rgba(255, 255, 255, 0.12) 22%, transparent)',
    color: 'var(--text-muted, rgba(255, 255, 255, 0.6))'
  },

  '.two-factor-status-text': {
    flex: 1,
    minWidth: 0
  },

  '.two-factor-status-title': {
    fontSize: '15px',
    fontWeight: 650,
    margin: 0,
    marginBottom: '4px'
  },

  '.two-factor-status-hint': {
    margin: 0,
    fontSize: '13px',
    color: 'var(--text-muted, rgba(255, 255, 255, 0.6))',
    lineHeight: 1.5
  },

  '.two-factor-status-badge': {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '4px 10px',
    borderRadius: '999px',
    fontSize: '11px',
    fontWeight: 700,
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
    flexShrink: 0
  },

  '.two-factor-status-badge.on': {
    backgroundColor: 'color-mix(in srgb, #16853f 22%, transparent)',
    color: '#41d67a'
  },

  '.two-factor-status-badge.off': {
    backgroundColor: 'color-mix(in srgb, rgba(255, 255, 255, 0.12) 22%, transparent)',
    color: 'var(--text-muted, rgba(255, 255, 255, 0.7))'
  },

  '.two-factor-regen-row': {
    display: 'flex',
    gap: '10px',
    marginTop: '14px',
    alignItems: 'center',
    flexWrap: 'wrap'
  },

  '.two-factor-regen-row .two-factor-code-input': {
    width: '160px',
    fontSize: '16px',
    padding: '8px 10px',
    letterSpacing: '0.25em'
  },

  '.two-factor-setup-layout': {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
    gap: '24px',
    alignItems: 'start'
  },

  '.two-factor-qr-column': {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '10px'
  },

  '.two-factor-qr-wrap': {
    padding: '12px',
    backgroundColor: '#fff',
    borderRadius: '12px',
    display: 'inline-flex'
  },

  '.two-factor-qr': {
    display: 'block',
    width: '200px',
    height: '200px'
  },

  '.two-factor-qr-hint': {
    margin: 0,
    fontSize: '12px',
    color: 'var(--text-muted, rgba(255, 255, 255, 0.6))',
    textAlign: 'center',
    maxWidth: '240px'
  },

  '.two-factor-manual-column': {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },

  '.two-factor-manual-title': {
    fontSize: '14px',
    fontWeight: 650,
    margin: 0
  },

  '.two-factor-manual-hint': {
    margin: 0,
    fontSize: '13px',
    color: 'var(--text-muted, rgba(255, 255, 255, 0.65))',
    lineHeight: 1.5
  },

  '.two-factor-secret-row': {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap'
  },

  '.two-factor-secret-row .settings-cf-code': {
    fontSize: '13px',
    padding: '6px 10px',
    wordBreak: 'break-all'
  },

  '.two-factor-verify-row': {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },

  '.two-factor-verify-row .two-factor-code-input': {
    fontSize: '18px',
    letterSpacing: '0.3em'
  },

  '.two-factor-action-row': {
    display: 'flex',
    gap: '10px',
    flexWrap: 'wrap'
  },

  '.two-factor-disable-block': {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    padding: '20px',
    borderRadius: '12px',
    backgroundColor: 'color-mix(in srgb, #ff5d5d 6%, transparent)',
    border: '1px solid color-mix(in srgb, #ff5d5d 22%, transparent)'
  },

  // Backup codes modal
  '.two-factor-backup-modal': {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1300,
    padding: '24px'
  },

  '.two-factor-backup-card': {
    backgroundColor: 'var(--bg-panel)',
    borderRadius: '12px',
    border: '1px solid var(--border-subtle)',
    boxShadow: 'var(--shadow-modal)',
    padding: '28px',
    width: '100%',
    maxWidth: '440px'
  },

  '.two-factor-backup-header': {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '12px'
  },

  '.two-factor-backup-icon': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '36px',
    height: '36px',
    borderRadius: '8px',
    backgroundColor: 'color-mix(in srgb, #d7a84b 20%, transparent)',
    color: '#d7a84b'
  },

  '.two-factor-backup-title': {
    margin: 0,
    fontSize: '18px',
    fontWeight: 650
  },

  '.two-factor-backup-subtitle': {
    margin: 0,
    marginBottom: '18px',
    color: 'var(--text-muted, rgba(255, 255, 255, 0.7))',
    fontSize: '13px',
    lineHeight: 1.5
  },

  '.two-factor-backup-grid': {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: '8px',
    marginBottom: '20px'
  },

  '.two-factor-backup-code': {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 12px',
    borderRadius: '8px',
    backgroundColor: 'var(--bg-panel-inset, #2a2a2a)',
    border: '1px solid var(--border-subtle)',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSize: '14px'
  },

  '.two-factor-backup-code-index': {
    color: 'var(--text-muted, rgba(255, 255, 255, 0.5))',
    fontSize: '12px'
  },

  '.two-factor-backup-code-value': {
    color: 'var(--text, #fff)',
    letterSpacing: '0.08em'
  },

  '.page-documents': {
    padding: '32px'
  },

  '.documents-header': {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    marginBottom: '22px',
    maxWidth: '1080px',
    margin: '0 auto 22px'
  },

  '.documents-header-icon': {
    width: '46px',
    height: '46px',
    borderRadius: '12px',
    display: 'grid',
    placeItems: 'center',
    flexShrink: 0,
    color: 'var(--accent)',
    backgroundColor: 'color-mix(in srgb, var(--accent) 10%, var(--bg-panel))',
    border: '1px solid color-mix(in srgb, var(--accent) 22%, var(--border-subtle))'
  },

  '.documents-title': {
    margin: 0,
    fontSize: '24px',
    lineHeight: 1.2,
    color: 'var(--text-primary)'
  },

  '.documents-subtitle': {
    margin: '5px 0 0',
    color: 'var(--text-muted)',
    fontSize: '13px',
    lineHeight: 1.5
  },

  '.docs-tabs': {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    maxWidth: '1080px',
    margin: '0 auto 22px',
    padding: '6px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '12px',
    backgroundColor: 'var(--bg-panel)',
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.04)'
  },

  '.docs-tab': {
    flex: '1 1 auto',
    minWidth: '200px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '11px 14px',
    border: '1px solid transparent',
    borderRadius: '8px',
    backgroundColor: 'transparent',
    color: 'var(--text-muted)',
    fontSize: '13px',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease',
    fontFamily: 'inherit'
  },

  '.docs-tab:hover': {
    color: 'var(--text-primary)',
    backgroundColor: 'color-mix(in srgb, var(--accent) 6%, transparent)'
  },

  '.docs-tab.active': {
    color: 'var(--accent)',
    backgroundColor: 'color-mix(in srgb, var(--accent) 10%, var(--bg-panel))',
    borderColor: 'color-mix(in srgb, var(--accent) 28%, var(--border-subtle))'
  },

  '.docs-tab-label': {
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSize: '12px',
    letterSpacing: '0.01em'
  },

  '.docs-tab-active-dot': {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: 'var(--accent)'
  },

  '.docs-content': {
    maxWidth: '1080px',
    margin: '0 auto'
  },

  '.docs-package': {
    padding: '28px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '14px',
    backgroundColor: 'var(--bg-panel)',
    boxShadow: '0 10px 30px rgba(0, 0, 0, 0.04)'
  },

  '.docs-section-title': {
    margin: '0 0 14px',
    fontSize: '20px',
    lineHeight: 1.3,
    color: 'var(--text-primary)',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace'
  },

  '.docs-subsection-title': {
    margin: '24px 0 10px',
    fontSize: '13px',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    color: 'var(--text-muted)'
  },

  '.docs-lead': {
    margin: '0 0 18px',
    color: 'var(--text-secondary)',
    fontSize: '14px',
    lineHeight: 1.6
  },

  '.docs-text': {
    margin: '0 0 10px',
    color: 'var(--text-secondary)',
    fontSize: '13.5px',
    lineHeight: 1.65
  },

  '.docs-text code': {
    padding: '1px 6px',
    borderRadius: '4px',
    backgroundColor: 'color-mix(in srgb, var(--accent) 10%, var(--bg-elevated, rgba(0, 0, 0, 0.18)))',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSize: '12.5px',
    color: 'var(--text-primary)'
  },

  '.docs-strong': {
    color: 'var(--text-primary)',
    fontWeight: 600
  },

  '.docs-code': {
    margin: '0 0 14px',
    padding: '16px 18px',
    borderRadius: '10px',
    backgroundColor: 'rgba(0, 0, 0, 0.32)',
    border: '1px solid var(--border-subtle)',
    color: 'rgba(255, 255, 255, 0.88)',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSize: '13px',
    lineHeight: 1.6,
    overflowX: 'auto',
    whiteSpace: 'pre'
  },

  '.docs-code code': {
    background: 'none',
    padding: 0,
    color: 'inherit',
    fontSize: 'inherit'
  },

  '.docs-list': {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    margin: '0 0 14px',
    padding: '0'
  },

  '.docs-list-item': {
    display: 'flex',
    alignItems: 'baseline',
    gap: '8px',
    flexWrap: 'wrap',
    color: 'var(--text-secondary)',
    fontSize: '13.5px',
    lineHeight: 1.6
  },

  '.docs-list-item code': {
    padding: '1px 6px',
    borderRadius: '4px',
    backgroundColor: 'color-mix(in srgb, var(--accent) 10%, var(--bg-elevated, rgba(0, 0, 0, 0.18)))',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSize: '12.5px',
    color: 'var(--text-primary)'
  },

  '.docs-method-grid': {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
    gap: '8px',
    margin: '0'
  },

  '.docs-method-card': {
    display: 'flex',
    flexDirection: 'column',
    gap: '3px',
    padding: '10px 12px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '8px',
    backgroundColor: 'color-mix(in srgb, var(--bg-elevated, rgba(0, 0, 0, 0.18)) 50%, transparent)',
    transition: 'border-color 0.15s ease, background-color 0.15s ease'
  },

  '.docs-method-card:hover': {
    borderColor: 'color-mix(in srgb, var(--accent) 30%, var(--border-subtle))'
  },

  '.docs-method-name': {
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSize: '12.5px',
    color: 'var(--text-primary)',
    fontWeight: 500
  },

  '.docs-method-hint': {
    fontSize: '12px',
    color: 'var(--text-muted)',
    lineHeight: 1.4
  },

  '.docs-options-table': {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    margin: '0'
  },

  '.docs-option-row': {
    display: 'grid',
    gridTemplateColumns: 'minmax(180px, 1.3fr) minmax(120px, 0.8fr) minmax(80px, 0.5fr) minmax(0, 2fr)',
    gap: '12px',
    alignItems: 'center',
    padding: '10px 12px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '8px',
    backgroundColor: 'color-mix(in srgb, var(--bg-elevated, rgba(0, 0, 0, 0.18)) 40%, transparent)',
    fontSize: '12.5px',
    lineHeight: 1.5
  },

  '.docs-option-name': {
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSize: '12.5px',
    color: 'var(--text-primary)',
    fontWeight: 500
  },

  '.docs-option-type': {
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSize: '12px',
    color: 'var(--accent)',
    opacity: 0.85
  },

  '.docs-option-default': {
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSize: '12px',
    color: 'var(--text-muted)'
  },

  '.docs-option-desc': {
    color: 'var(--text-secondary)'
  },

  '.docs-footer': {
    margin: '24px 0 0',
    paddingTop: '18px',
    borderTop: '1px solid var(--border-subtle)',
    color: 'var(--text-muted)',
    fontSize: '13px'
  },

  '.docs-footer a': {
    color: 'var(--accent)',
    textDecoration: 'none'
  },

  '.docs-footer a:hover': {
    textDecoration: 'underline'
  },

})

css.mediaMaxWidth('760px', {
  '.page-servers': {
    padding: '20px'
  },
  '.servers-layout': {
    gridTemplateColumns: 'minmax(0, 1fr)'
  },
  '.servers-create-panel': {
    position: 'static'
  },
  '.servers-card-header': {
    alignItems: 'flex-start',
    flexWrap: 'wrap'
  },
  '.servers-card-actions': {
    width: '100%',
    paddingLeft: '50px'
  },
  '.page-settings': {
    padding: '20px'
  },
  '.settings-layout': {
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: '16px'
  },
  '.settings-sidebar': {
    position: 'static'
  },
  '.settings-nav': {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))'
  },
  '.settings-panel': {
    padding: '22px'
  },
  '.settings-cf-account': {
    flexDirection: 'column'
  },
  '.settings-cf-account-actions': {
    width: '100%'
  },
  '.settings-cf-edit-grid': {
    width: '100%'
  }
})

css.mediaMaxWidth('480px', {
  '.page-servers': {
    padding: '14px'
  },
  '.servers-page-header': {
    alignItems: 'flex-start'
  },
  '.servers-page-header > .servers-secondary-btn': {
    fontSize: 0,
    width: '34px',
    padding: 0
  },
  '.servers-card-stats': {
    gridTemplateColumns: 'minmax(0, 1fr)'
  },
  '.servers-quota-grid': {
    gridTemplateColumns: 'minmax(0, 1fr)'
  },
  '.servers-quota-caps': {
    alignItems: 'flex-start',
    flexDirection: 'column'
  },
  '.servers-spec-grid': {
    gridTemplateColumns: 'minmax(0, 1fr)'
  },
  '.servers-spec-storage': {
    gridColumn: 'auto'
  },
  '.servers-card-actions': {
    paddingLeft: 0
  },
  '.servers-card-actions button': {
    flex: 1
  },
  '.servers-user-row': {
    gridTemplateColumns: 'minmax(0, 1fr) 30px'
  },
  '.servers-user-row input[type="password"]': {
    gridColumn: '1 / -1',
    gridRow: 2
  },
  '.page-settings': {
    padding: '14px'
  },
  '.settings-nav': {
    gridTemplateColumns: 'minmax(0, 1fr)'
  },
  '.settings-panel': {
    padding: '18px'
  },
  '.settings-row': {
    alignItems: 'flex-start',
    flexDirection: 'column'
  },
  '.settings-cf-form-grid, .settings-cf-edit-grid': {
    gridTemplateColumns: 'minmax(0, 1fr)'
  },
  '.settings-cf-section': {
    padding: '15px'
  },
  '.settings-cf-section-header': {
    flexDirection: 'column'
  },
  '.settings-cf-button-row': {
    width: '100%'
  },
  '.settings-cf-button-row button': {
    flex: 1
  },
  '.page-documents': {
    padding: '20px'
  },
  '.docs-package': {
    padding: '18px'
  },
  '.docs-option-row': {
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: '4px'
  },
  '.docs-method-grid': {
    gridTemplateColumns: 'minmax(0, 1fr)'
  }
})


css.keyframe('package-pulse', {
  '0%': { opacity: '1' },
  '50%': { opacity: '0.3' },
  '100%': { opacity: '1' }
})

css.keyframe('settings-spin', {
  '0%': { transform: 'rotate(0deg)' },
  '100%': { transform: 'rotate(360deg)' }
})

css.keyframe('servers-status-pulse', {
  '0%': { boxShadow: '0 0 0 0 color-mix(in srgb, #16853f 50%, transparent)' },
  '70%': { boxShadow: '0 0 0 5px color-mix(in srgb, #16853f 0%, transparent)' },
  '100%': { boxShadow: '0 0 0 0 color-mix(in srgb, #16853f 0%, transparent)' }
})


// Inject styles into document
css.inject('app-styles')
