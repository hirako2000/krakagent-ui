class LogsService {
  constructor() {
    this.logs = []
  }
  
  async getLogs() {
    return [...this.logs]
  }
  
  addLog(log) {
    this.logs.unshift(log)
    window.dispatchEvent(new CustomEvent('log-added', { detail: log }))
  }
  
  clearLogs() {
    this.logs = []
    window.dispatchEvent(new CustomEvent('logs-cleared'))
  }
}