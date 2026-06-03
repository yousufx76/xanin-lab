export async function generateReceipt({
  receiptNumber,
  clientName,
  method,
  number,
  trxId,
  amount,
  forTitle,
  date,
}) {
  return new Promise((resolve) => {
    const W = 600
    const H = 900
    const canvas = document.createElement("canvas")
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext("2d")

    // ── Load logo then draw ──────────────────────────────────
    const logo = new Image()
    logo.src = "/logo.png"
    logo.onload = () => draw(logo)
    logo.onerror = () => draw(null)

    function draw(logoImg) {
      // ── Background ────────────────────────────────────────
      ctx.fillStyle = "#0f0f14"
      ctx.fillRect(0, 0, W, H)

      // ── Top accent bar ────────────────────────────────────
      const grad = ctx.createLinearGradient(0, 0, W, 0)
      grad.addColorStop(0, "#6366f1")
      grad.addColorStop(1, "#818cf8")
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, W, 5)

      // ── Helper functions ──────────────────────────────────
      function text(str, x, y, font, color, align = "left") {
        ctx.font = font
        ctx.fillStyle = color
        ctx.textAlign = align
        ctx.fillText(str, x, y)
      }

      function line(y) {
        ctx.strokeStyle = "#2a2a3a"
        ctx.lineWidth = 1
        ctx.setLineDash([6, 4])
        ctx.beginPath()
        ctx.moveTo(40, y)
        ctx.lineTo(W - 40, y)
        ctx.stroke()
        ctx.setLineDash([])
      }

      function row(label, value, y, valueColor = "#f0f0f8") {
        text(label, 50, y, "14px Inter, sans-serif", "#6b7280")
        text(value, W - 50, y, "14px Inter, sans-serif", valueColor, "right")
      }

      // ── Logo area ─────────────────────────────────────────
      if (logoImg) {
        // Draw logo image in a circle clip
        ctx.save()
        ctx.beginPath()
        ctx.arc(70, 70, 28, 0, Math.PI * 2)
        ctx.clip()
        ctx.drawImage(logoImg, 42, 42, 56, 56)
        ctx.restore()

        // Circle border
        ctx.beginPath()
        ctx.arc(70, 70, 28, 0, Math.PI * 2)
        ctx.strokeStyle = "rgba(99,102,241,0.4)"
        ctx.lineWidth = 1.5
        ctx.stroke()
      } else {
        // Fallback: X letter
        ctx.beginPath()
        ctx.arc(70, 70, 28, 0, Math.PI * 2)
        ctx.fillStyle = "rgba(99,102,241,0.15)"
        ctx.fill()
        ctx.strokeStyle = "rgba(99,102,241,0.4)"
        ctx.lineWidth = 1.5
        ctx.stroke()
        text("X", 70, 78, "bold 28px Inter, sans-serif", "#6366f1", "center")
      }

      // Brand name
      text("XANIN XZ", 110, 60, "bold 18px Inter, sans-serif", "#f0f0f8")
      text("xaninstudio@gmail.com", 110, 80, "12px Inter, sans-serif", "#6b7280")
      text("xaninxz.com", 110, 96, "12px Inter, sans-serif", "#6b7280")

      // ── RECEIPT title ─────────────────────────────────────
      text("PAYMENT RECEIPT", W / 2, 150, "bold 13px Inter, sans-serif", "#6366f1", "center")

      // Receipt number box
      ctx.fillStyle = "rgba(99,102,241,0.08)"
      ctx.strokeStyle = "rgba(99,102,241,0.2)"
      ctx.lineWidth = 1
      roundRect(ctx, 150, 162, 300, 36, 8)
      text(receiptNumber, W / 2, 185, "bold 14px 'Courier New', monospace", "#818cf8", "center")

      // ── Divider ───────────────────────────────────────────
      line(215)

      // ── Details rows ──────────────────────────────────────
      let y = 250
      const gap = 38

      row("Date", date, y)
      y += gap

      row("Client", clientName, y)
      y += gap

      row("Payment Method", method.toUpperCase(), y, methodColor(method))
      y += gap

      row("Sent To Number", number, y)
      y += gap

      row("For", forTitle, y)
      y += gap

      line(y + 10)
      y += 40

      // TrxID
      text("TRANSACTION ID", 50, y, "11px Inter, sans-serif", "#6b7280")
      y += 22
      ctx.fillStyle = "#1c1c28"
      ctx.beginPath()
      ctx.roundRect(40, y, W - 80, 44, 8)
      ctx.fill()
      text(trxId, W / 2, y + 27, "bold 15px 'Courier New', monospace", "#818cf8", "center")
      y += 70

      line(y)
      y += 35

      // Amount
      text("AMOUNT PAID", W / 2, y, "11px Inter, sans-serif", "#6b7280", "center")
      y += 32
      text(amount, W / 2, y, "bold 36px Inter, sans-serif", "#f0f0f8", "center")
      y += 50

      line(y)
      y += 35

      // ── Status badge ──────────────────────────────────────
      ctx.fillStyle = "rgba(245,158,11,0.1)"
      ctx.strokeStyle = "rgba(245,158,11,0.3)"
      ctx.lineWidth = 1
      roundRect(ctx, 150, y, 300, 38, 8)
      text("⏳  PENDING VERIFICATION", W / 2, y + 24, "bold 12px Inter, sans-serif", "#f59e0b", "center")
      y += 60

      // ── Note ──────────────────────────────────────────────
      ctx.font = "11px Inter, sans-serif"
      ctx.fillStyle = "#4b5563"
      ctx.textAlign = "center"
      ctx.fillText("This receipt is auto-generated. Payment is subject to", W / 2, y)
      ctx.fillText("verification by XANIN Studio. Keep this safe.", W / 2, y + 18)

      // ── Bottom bar ────────────────────────────────────────
      ctx.fillStyle = grad
      ctx.fillRect(0, H - 5, W, 5)

      // ── Export ────────────────────────────────────────────
      const dataUrl = canvas.toDataURL("image/jpeg", 0.95)
      resolve(dataUrl)
    }
  })
}

function methodColor(method) {
  const map = {
    bkash: "#ec4899",
    rocket: "#a855f7",
    nagad: "#f97316",
  }
  return map[method?.toLowerCase()] || "#f0f0f8"
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
}

export function downloadReceipt(dataUrl, clientName, receiptNumber) {
  const a = document.createElement("a")
  a.href = dataUrl
  a.download = `XANIN-Receipt-${receiptNumber}-${clientName}.jpg`
  a.click()
}