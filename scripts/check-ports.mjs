// Stops "npm run dev" with a clear message when a port it needs is taken.
import net from 'node:net'

const isTaken = (port, host) =>
  new Promise((resolve) => {
    const socket = net.connect({ port, host })
    socket.setTimeout(1000)
    socket.once('connect', () => { socket.destroy(); resolve(true) })
    socket.once('timeout', () => { socket.destroy(); resolve(false) })
    socket.once('error', () => resolve(false))
  })

for (const port of process.argv.slice(2).map(Number)) {
  if ((await isTaken(port, '127.0.0.1')) || (await isTaken(port, '::1'))) {
    console.error(`\nPort ${port} is already in use. Accountable may already be running in another window.`)
    console.error('Close that program, then run the command again.\n')
    process.exit(1)
  }
}
