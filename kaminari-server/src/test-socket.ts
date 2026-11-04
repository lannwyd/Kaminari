import { io } from 'socket.io-client'

const socket = io('http://localhost:3000', {
    auth: { token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJkYjZkYzQ5YS04MWQwLTQ3NTgtOGU1OC0zNTI2YjM1NTA5ZmMiLCJpYXQiOjE3OTM4MjY2ODYsImV4cCI6MTc5NDQzMTQ4Nn0.jklR4Wxj3Y0Mpf2NJo0qEUnPoCNpWy6czwRkEC9Mn2I' }
})

socket.on('connect', () => {
    console.log('connected')
    socket.emit('channel:join', '3bc9e8a1-8900-40a3-b9a3-f02549c7fb09')
})

socket.on('connect_error', (e) => console.log('error:', e.message))
socket.on('presence:list', (l) => console.log('online:', l))
socket.on('message:new', (m) => console.log('NEW:', m.content))
socket.on('message:update', (m) => console.log('UPDATE:', m.content))
socket.on('message:delete', (m) => console.log('DELETE:', m.id))
socket.on('dm:new', (m) => console.log('DM:', m.content))