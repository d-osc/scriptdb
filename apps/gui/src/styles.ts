import { CreateStyle } from 'elit/style'

// Application styles
const css = new CreateStyle()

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
  '#root > span, .app > span, .main-content > span, .editor-container > span, .sidebar > span, .header > span, .header-left > span, .header-right > span, .editor-header > span, .form-actions > span, .output-panel > span': {
    display: 'contents'
  },

  // Connection Modal
  '.modal-overlay': {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    backdropFilter: 'blur(4px)'
  },

  '.connection-modal': {
    backgroundColor: '#1e1e1e',
    borderRadius: '12px',
    padding: '2.5rem',
    maxWidth: '600px',
    width: '90%',
    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)',
    border: '1px solid #333'
  },

  '.modal-header': {
    textAlign: 'center',
    marginBottom: '2rem'
  },

  '.modal-header svg': {
    color: '#4caf50',
    marginBottom: '1rem'
  },

  '.modal-header h1': {
    fontSize: '2rem',
    marginBottom: '0.5rem',
    fontWeight: 600
  },

  '.modal-header p': {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: '0.95rem'
  },

  '.connection-form': {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem'
  },

  '.form-section': {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem'
  },

  '.form-section label': {
    fontWeight: 500,
    fontSize: '0.9rem',
    color: 'rgba(255, 255, 255, 0.8)'
  },

  '.form-section input': {
    padding: '0.75rem 1rem',
    fontSize: '1rem',
    borderRadius: '6px'
  },

  '.connection-string': {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    border: '1px solid #333',
    borderRadius: '6px',
    overflow: 'hidden'
  },

  '.connection-string .protocol': {
    padding: '0.75rem 1rem',
    backgroundColor: '#1a1a1a',
    borderRight: '1px solid #333',
    color: '#4caf50',
    fontFamily: "'Courier New', monospace",
    fontWeight: 600
  },

  '.connection-string input': {
    flex: 1,
    border: 'none',
    background: 'transparent',
    padding: '0.75rem 1rem',
    outline: 'none'
  },

  '.form-row': {
    display: 'grid',
    gridTemplateColumns: '2fr 1fr',
    gap: '1rem'
  },

  '.auth-toggle': {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem 0'
  },

  '.auth-toggle input[type="checkbox"]': {
    width: 'auto',
    margin: 0
  },

  '.form-actions': {
    marginTop: '1rem',
    display: 'flex',
    gap: '1rem'
  },

  '.btn-primary': {
    flex: 1,
    padding: '0.875rem 1.5rem',
    backgroundColor: '#4caf50',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    fontSize: '1rem',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'background-color 0.2s'
  },

  '.btn-primary:hover:not(:disabled)': {
    backgroundColor: '#45a049'
  },

  '.btn-primary:disabled': {
    backgroundColor: '#2a2a2a',
    color: 'rgba(255, 255, 255, 0.4)',
    cursor: 'not-allowed'
  },

  // Header
  '.header': {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1rem 1.5rem',
    backgroundColor: '#1a1a1a',
    borderBottom: '1px solid #333'
  },

  '.header-left': {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    flex: 1
  },

  '.header-left h1': {
    fontSize: '1.5rem',
    fontWeight: 600
  },

  '.version-badge': {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '0.25rem 0.5rem',
    backgroundColor: '#2a2a2a',
    borderRadius: '4px',
    fontSize: '0.75rem',
    color: '#4caf50',
    fontWeight: 600,
    border: '1px solid #333'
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
    backgroundColor: '#2a2a2a',
    borderRadius: '4px',
    fontSize: '0.9rem',
    color: 'rgba(255, 255, 255, 0.7)'
  },

  '.header-right': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '1rem',
    flex: 1
  },

  '.disconnect-btn': {
    padding: '0.5rem 1rem',
    backgroundColor: '#f44336',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '0.9rem',
    transition: 'background-color 0.2s'
  },

  '.disconnect-btn:hover': {
    backgroundColor: '#da190b'
  },

  // Main Content
  '.main-content': {
    display: 'flex',
    flex: 1,
    overflow: 'hidden'
  },

  '.sidebar': {
    width: '250px',
    backgroundColor: '#1a1a1a',
    borderRight: '1px solid #333',
    display: 'flex',
    flexDirection: 'column'
  },

  '.sidebar-header': {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1rem',
    borderBottom: '1px solid #333'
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
    color: '#4caf50',
    backgroundColor: 'transparent',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    transition: 'all 0.2s'
  },

  '.sidebar-header button:hover': {
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    color: '#66bb6a'
  },

  '.database-tree': {
    padding: '0.5rem',
    overflowY: 'auto',
    overflowX: 'hidden'
  },

  '.database-tree::-webkit-scrollbar': {
    width: '8px'
  },

  '.database-tree::-webkit-scrollbar-track': {
    background: '#1a1a1a'
  },

  '.database-tree::-webkit-scrollbar-thumb': {
    background: '#4a4a4a',
    borderRadius: '4px'
  },

  '.database-tree::-webkit-scrollbar-thumb:hover': {
    background: '#5a5a5a'
  },

  '.server-group-header': {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem',
    borderRadius: '4px',
    cursor: 'pointer',
    userSelect: 'none',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    marginBottom: '0.5rem',
    transition: 'background-color 0.2s'
  },

  '.server-group-header:hover': {
    backgroundColor: 'rgba(255, 255, 255, 0.05)'
  },

  '.server-name': {
    flex: 1,
    fontSize: '0.9rem',
    fontWeight: 600,
    color: '#4fc3f7'
  },

  '.db-count': {
    fontSize: '0.75rem',
    color: 'rgba(255, 255, 255, 0.5)',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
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
    backgroundColor: '#2a2a2a'
  },

  '.db-item.active': {
    backgroundColor: '#333'
  },

  '.db-expand-icon': {
    width: '12px',
    fontSize: '0.7rem',
    color: '#888',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center'
  },

  '.db-name': {
    flex: 1,
    fontSize: '0.9rem'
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
    color: '#888',
    borderRadius: '3px',
    transition: 'all 0.2s'
  },

  '.db-actions button:first-child:hover': {
    color: '#4caf50',
    backgroundColor: 'rgba(76, 175, 80, 0.1)'
  },

  '.db-actions button:last-child:hover': {
    color: '#f44336',
    backgroundColor: 'rgba(244, 67, 54, 0.1)'
  },

  '.db-details': {
    paddingLeft: '2rem',
    paddingTop: '0.25rem',
    paddingBottom: '0.5rem',
    fontSize: '0.8rem',
    color: 'rgba(255, 255, 255, 0.6)'
  },

  '.db-detail-item': {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '0.25rem 0.5rem',
    borderRadius: '2px'
  },

  '.db-detail-item:hover': {
    backgroundColor: 'rgba(255, 255, 255, 0.03)'
  },

  '.db-detail-label': {
    color: 'rgba(255, 255, 255, 0.5)'
  },

  '.db-detail-value': {
    color: '#9cdcfe',
    fontWeight: 500
  },

  // Editor Container
  '.editor-container': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden'
  },

  '.editor-header': {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    backgroundColor: '#2d2d30',
    borderBottom: '1px solid #252526',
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
    background: '#202124',
    border: 'none',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'all 0.08s ease',
    color: 'rgba(255, 255, 255, 0.5)',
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
    boxShadow: '4px 0 0 0 #202124',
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
    boxShadow: '-4px 0 0 0 #202124',
    display: 'none'
  },

  '.editor-tab:hover': {
    background: '#292a2d',
    color: 'rgba(255, 255, 255, 0.8)'
  },

  '.editor-tab.active': {
    background: '#1e1e1e',
    color: '#ffffff',
    zIndex: 1
  },

  '.editor-tab[draggable="true"]': {
    cursor: 'move'
  },

  '.editor-tab.active::before, .editor-tab.active::after': {
    display: 'block',
    boxShadow: '4px 0 0 0 #1e1e1e'
  },

  '.editor-tab.active::after': {
    boxShadow: '-4px 0 0 0 #1e1e1e'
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
    background: '#0e639c',
    border: 'none',
    borderRadius: '2px',
    cursor: 'pointer',
    transition: 'all 0.08s ease',
    color: 'white',
    flexShrink: 0
  },

  '.tab-execute-btn:hover:not(:disabled)': {
    background: '#1177bb'
  },

  '.tab-execute-btn:disabled': {
    opacity: 0.3,
    cursor: 'not-allowed',
    background: '#3a3a3a'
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
    background: 'rgba(255, 255, 255, 0.15)'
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
    color: 'rgba(255, 255, 255, 0.5)',
    transition: 'all 0.08s ease',
    flexShrink: 0,
    marginLeft: '4px',
    marginBottom: '1px'
  },

  '.new-tab-btn:hover': {
    background: 'rgba(255, 255, 255, 0.08)',
    color: 'rgba(255, 255, 255, 0.9)'
  },

  '.editor': {
    flex: 1,
    minHeight: '300px',
    overflow: 'hidden'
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
    backgroundColor: '#252526',
    borderTop: '1px solid #333',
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
    color: 'rgba(255, 255, 255, 0.4)',
    whiteSpace: 'nowrap'
  },

  '.recently-closed-tab': {
    padding: '0.05rem 0.35rem',
    fontSize: '0.6rem',
    backgroundColor: '#1a1a1a',
    border: '1px solid #2a2a2a',
    borderRadius: '2px',
    color: 'rgba(255, 255, 255, 0.6)',
    cursor: 'pointer',
    transition: 'all 0.15s',
    whiteSpace: 'nowrap',
    lineHeight: 1.3
  },

  '.recently-closed-tab:hover': {
    backgroundColor: '#2a2a2a',
    borderColor: '#3a3a3a',
    color: '#ffffff'
  },

  '.bottom-bar-btn': {
    padding: '0.1rem 0.4rem',
    fontSize: '0.65rem',
    backgroundColor: '#1a1a1a',
    border: '1px solid #3a3a3a',
    borderRadius: '2px',
    color: 'rgba(255, 255, 255, 0.6)',
    cursor: 'pointer',
    transition: 'all 0.15s',
    whiteSpace: 'nowrap',
    lineHeight: 1.3
  },

  '.bottom-bar-btn:hover': {
    backgroundColor: '#2a2a2a',
    borderColor: '#4a4a4a',
    color: 'rgba(255, 255, 255, 0.9)'
  },

  '.bottom-bar-btn.active': {
    backgroundColor: '#264f78',
    borderColor: '#264f78',
    color: '#ffffff'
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
    position: 'relative',
    borderTop: '1px solid #333',
    display: 'flex',
    flexDirection: 'column'
  },

  '.resize-bar': {
    position: 'absolute',
    top: '-2px',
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
    backgroundColor: 'rgba(14, 99, 156, 0.5)',
    height: '6px',
    top: '-3px'
  },

  '.resize-bar:active': {
    backgroundColor: '#0e639c'
  },

  '.output-header': {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.25rem 0.75rem',
    backgroundColor: '#252526',
    borderBottom: '1px solid #333',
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
    color: 'rgba(255, 255, 255, 0.5)',
    cursor: 'pointer',
    fontSize: '0.7rem',
    transition: 'all 0.15s',
    lineHeight: 1.3
  },

  '.output-tab:hover': {
    color: 'rgba(255, 255, 255, 0.8)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)'
  },

  '.output-tab.active': {
    color: '#ffffff',
    backgroundColor: '#1e1e1e',
    borderColor: '#3a3a3a'
  },

  '.clear-shell-btn': {
    padding: '0.15rem 0.5rem',
    backgroundColor: '#2a2a2a',
    border: '1px solid #3a3a3a',
    borderRadius: '2px',
    color: 'rgba(255, 255, 255, 0.6)',
    cursor: 'pointer',
    fontSize: '0.65rem',
    transition: 'all 0.15s',
    lineHeight: 1.3
  },

  '.clear-shell-btn:hover': {
    backgroundColor: '#3a3a3a',
    color: '#ffffff'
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
    color: 'rgba(255, 255, 255, 0.5)',
    cursor: 'pointer',
    fontSize: '1rem',
    lineHeight: 1,
    transition: 'all 0.2s'
  },

  '.toggle-output-btn:hover': {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    color: '#ffffff'
  },

  '.output': {
    flex: 1,
    padding: '1rem',
    overflow: 'auto',
    fontFamily: "'Courier New', monospace",
    fontSize: '0.9rem',
    backgroundColor: '#0a0a0a',
    color: '#0f0',
    whiteSpace: 'pre-wrap',
    wordWrap: 'break-word',
    margin: 0
  },

  // Shell Container
  '.shell-container': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#0a0a0a',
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
    color: '#4caf50',
    marginBottom: '0.25rem',
    fontWeight: 600
  },

  '.shell-output': {
    color: 'rgba(255, 255, 255, 0.9)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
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
    backgroundColor: '#0a0a0a',
    overflow: 'hidden'
  },

  // Output Container
  '.output-container': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#0a0a0a',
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
    backgroundColor: '#2a2a2a',
    border: '1px solid #3a3a3a',
    borderRadius: '2px',
    color: 'rgba(255, 255, 255, 0.8)',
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
    backgroundColor: 'rgba(255, 255, 255, 0.05)'
  },

  '.console-expand-icon': {
    color: '#888',
    fontSize: '0.6rem',
    display: 'inline-flex',
    alignItems: 'center',
    minWidth: '12px'
  },

  '.console-log-type': {
    fontWeight: 600,
    color: '#aaa'
  },

  '.console-log-time': {
    color: '#666',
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
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: '2px',
    whiteSpace: 'pre-wrap',
    wordWrap: 'break-word',
    color: 'rgba(255, 255, 255, 0.85)',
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
    backgroundColor: 'rgba(255, 255, 255, 0.05)'
  },

  '.console-object-preview': {
    color: '#9cdcfe',
    fontSize: '0.75rem',
    fontStyle: 'italic'
  },

  // Tree view styles (VSCode-like)
  '.tree-view': {
    fontFamily: "'Consolas', 'Courier New', monospace",
    fontSize: '0.8rem',
    lineHeight: '1.5',
    padding: '0.5rem',
    color: '#d4d4d4',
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
    backgroundColor: 'rgba(255, 255, 255, 0.05)'
  },

  '.tree-expand-icon': {
    width: '12px',
    color: '#cccccc',
    fontSize: '0.7rem',
    display: 'inline-block',
    textAlign: 'center'
  },

  '.tree-bracket': {
    color: '#ffd700',
    fontWeight: 'bold'
  },

  '.tree-preview': {
    color: '#808080',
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
    color: '#9cdcfe',
    fontWeight: '500'
  },

  '.tree-string': {
    color: '#ce9178'
  },

  '.tree-number': {
    color: '#b5cea8'
  },

  '.tree-boolean': {
    color: '#569cd6'
  },

  '.tree-null': {
    color: '#569cd6',
    fontStyle: 'italic'
  },

  '.tree-undefined': {
    color: '#569cd6',
    fontStyle: 'italic'
  },

  '.shell-input-container': {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.75rem 1rem',
    backgroundColor: '#1a1a1a',
    borderTop: '1px solid #333'
  },

  '.shell-prompt': {
    color: '#4caf50',
    fontFamily: "'Courier New', monospace",
    fontSize: '1rem',
    fontWeight: 600
  },

  '.shell-input': {
    flex: 1,
    padding: '0.5rem',
    backgroundColor: '#0a0a0a',
    border: '1px solid #333',
    borderRadius: '4px',
    color: '#ffffff',
    fontFamily: "'Courier New', monospace",
    fontSize: '0.9rem',
    outline: 'none'
  },

  '.shell-input:focus': {
    borderColor: '#4caf50'
  },

  // Auth fields
  '.auth-fields': {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },

  // Empty state
  '.main-content.empty': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1a1a1a'
  },

  '.empty-state': {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: '1.2rem'
  },

  // Context Menu
  '.context-menu': {
    position: 'fixed',
    backgroundColor: '#252526',
    border: '1px solid #454545',
    borderRadius: '4px',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.5)',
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
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: '13px',
    cursor: 'pointer',
    transition: 'background-color 0.1s',
    textAlign: 'left'
  },

  '.context-menu-item:hover:not(:disabled)': {
    backgroundColor: '#0e639c'
  },

  '.context-menu-item:disabled': {
    color: 'rgba(255, 255, 255, 0.3)',
    cursor: 'not-allowed'
  },

  '.context-menu-item svg': {
    flexShrink: 0
  },

  '.context-menu-separator': {
    height: '1px',
    backgroundColor: '#454545',
    margin: '4px 0'
  }
})

// Inject styles into document
css.inject('app-styles')
