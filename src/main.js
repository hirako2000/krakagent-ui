// /app.js
import { createApp } from 'vue';
import App from './App.vue';
import './assets/style.css';
import router from './routes'
import { createPinia } from 'pinia'

const pinia = createPinia()
const app = createApp(App)

app.use(pinia)
app.use(router)
app.mount('#app')

// Debug
console.log('Router instance:', router)
console.log('Available routes:', router.getRoutes())