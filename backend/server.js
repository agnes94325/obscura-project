// 引入需要使用的套件及模組
import express from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { logger } from './middleware/logger.js'

// 建立 Express 伺服器
const app = express()
const PORT = 3000

// ========================================
// Middleware 中介軟體
// ========================================

// 記錄每一次的請求
app.use(logger)

// 讓 Express 能讀取 JSON 請求內容
app.use(express.json())

// ========================================
// 前端網頁設定
// ========================================

// 以 server.js 的位置找出同層的 frontend 資料夾
const backendDir = path.dirname(fileURLToPath(import.meta.url))
const frontendDir = path.join(backendDir, '..', 'frontend')

// 首頁及其 CSS、JS、圖片、字型都從 frontend 提供
app.use(express.static(frontendDir))

// ========================================
// API 健康檢查
// ========================================

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    time: new Date().toISOString()
  })
})

// ========================================
// 創作企劃資料
// ========================================

const projects = [
  {
    id: '1',
    name: '黑暗車站',
    status: '已結企'
  },
  {
    id: '2',
    name: 'Xenophobia',
    status: '已結企'
  },
  {
    id: '3',
    name: '黑海紀元：永生之鑰',
    status: '已結企'
  }
]

// ========================================
// GET 取得企劃清單、篩選企劃狀態
// ========================================

app.get('/api/projects', (req, res) => {
  const { status } = req.query

  const result = status
    ? projects.filter((p) => p.status === status)
    : projects

  res.json(result)
})

// ========================================
// GET 根據 ID 取得單一企劃
// ========================================

app.get('/api/projects/:id', (req, res) => {
  const project = projects.find((p) => p.id === req.params.id)

  if (!project) {
    return res.status(404).json({
      error: '找不到這個企劃'
    })
  }

  res.json(project)
})

// ========================================
// POST 新增一個企劃
// ========================================

app.post('/api/projects', (req, res) => {
  const { name, status } = req.body ?? {}

  if (!name || !status) {
    return res.status(400).json({
      error: '企劃名稱與狀態都要填'
    })
  }

  const project = {
    id: crypto.randomUUID(),
    name,
    status
  }

  projects.push(project)

  res.status(201).json(project)
})

// ========================================
// 啟動伺服器
// ========================================

app.listen(PORT, (err) => {
  if (err) throw err
  console.log(`http://localhost:${PORT}`)
})