import { PDFDocument, rgb, StandardFonts } from "pdf-lib"

export async function generateAgreementPDF(data) {
  const {
    clientName,
    projectTitle,
    projectType,
    deliverables,
    timeline,
    price,
    signature,
    date,
    paymentTerms,
    revisionPolicy,
    fileOwnership,
    cancellationPolicy,
  } = data

  const pdfDoc = await PDFDocument.create()
  const page = pdfDoc.addPage([595, 892])
  const { width, height } = page.getSize()

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)

  const indigo = rgb(0.388, 0.4, 0.945)
  const black = rgb(0.08, 0.08, 0.08)
  const gray = rgb(0.45, 0.45, 0.45)
  const lightGray = rgb(0.88, 0.88, 0.92)
  const bgLight = rgb(0.97, 0.97, 1)

  // ── Try to embed logo ────────────────────────────────────
  let logoImage = null
  try {
    const logoRes = await fetch("/logo.png")
    const logoBytes = await logoRes.arrayBuffer()
    logoImage = await pdfDoc.embedPng(logoBytes)
  } catch (e) {
    // logo not available, fallback to X
  }

  // White background
  page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(1, 1, 1) })

  // Top accent bar
  page.drawRectangle({ x: 0, y: height - 6, width, height: 6, color: indigo })

  // Header background
  page.drawRectangle({ x: 0, y: height - 92, width, height: 86, color: bgLight })

  // Logo
  if (logoImage) {
    page.drawImage(logoImage, { x: 36, y: height - 76, width: 44, height: 44 })
  } else {
    page.drawCircle({ x: 58, y: height - 54, size: 22, color: indigo })
    page.drawText("X", { x: 51, y: height - 60, size: 18, font: fontBold, color: rgb(1, 1, 1) })
  }

  // Brand name
  page.drawText("XANIN XZ", { x: 90, y: height - 46, size: 18, font: fontBold, color: indigo })
  page.drawText("CREATIVE STUDIO", { x: 90, y: height - 61, size: 8, font: fontRegular, color: gray })

  // Agreement label top right
  page.drawText("CLIENT AGREEMENT", { x: width - 148, y: height - 46, size: 9, font: fontBold, color: gray })
  page.drawText(`Date: ${date}`, { x: width - 148, y: height - 61, size: 8, font: fontRegular, color: gray })

  // Divider under header
  page.drawLine({ start: { x: 40, y: height - 100 }, end: { x: width - 40, y: height - 100 }, thickness: 0.5, color: lightGray })

  let currentY = height - 126

  // ── Helpers ──────────────────────────────────────────────
  function wrapText(text, maxChars) {
    const words = (text || "—").split(" ")
    const lines = []
    let current = ""
    words.forEach(word => {
      if ((current + word).length > maxChars) { lines.push(current.trim()); current = word + " " }
      else current += word + " "
    })
    if (current.trim()) lines.push(current.trim())
    return lines
  }

  function drawSectionTitle(num, label) {
    page.drawRectangle({ x: 40, y: currentY - 6, width: width - 80, height: 24, color: bgLight })
    page.drawRectangle({ x: 40, y: currentY - 6, width: 3, height: 24, color: indigo })
    page.drawText(`${num}  ${label}`, { x: 50, y: currentY + 3, size: 8, font: fontBold, color: indigo })
    currentY -= 34
  }

  function drawField(label, value) {
    page.drawText(label, { x: 40, y: currentY, size: 7, font: fontBold, color: gray })
    currentY -= 14
    const lines = wrapText(value, 88)
    lines.forEach(line => {
      page.drawText(line, { x: 40, y: currentY, size: 9.5, font: fontRegular, color: black })
      currentY -= 13
    })
    currentY -= 6
  }

  function drawTwoFields(label1, value1, label2, value2) {
    const col2X = width / 2 + 10
    page.drawText(label1, { x: 40, y: currentY, size: 7, font: fontBold, color: gray })
    page.drawText(label2, { x: col2X, y: currentY, size: 7, font: fontBold, color: gray })
    currentY -= 14
    page.drawText(value1 || "—", { x: 40, y: currentY, size: 9.5, font: fontRegular, color: black })
    page.drawText(value2 || "—", { x: col2X, y: currentY, size: 9.5, font: fontRegular, color: black })
    currentY -= 20
  }

  // ── 01 CLIENT DETAILS ────────────────────────────────────
  drawSectionTitle("01", "CLIENT DETAILS")
  drawField("CLIENT NAME", clientName)

  // ── 02 PROJECT DETAILS ───────────────────────────────────
  drawSectionTitle("02", "PROJECT DETAILS")
  drawField("PROJECT TITLE", projectTitle)
  drawTwoFields("PROJECT TYPE", projectType, "TIMELINE", timeline)
  drawField("DELIVERABLES", Array.isArray(deliverables) ? deliverables.join(", ") : deliverables)

  // ── 03 FINANCIAL TERMS ───────────────────────────────────
  drawSectionTitle("03", "FINANCIAL TERMS")
  drawField("PROJECT PRICE", price)
  drawField("PAYMENT TERMS", paymentTerms || "50% upfront · 50% on delivery")

  // Note box
  const noteLines = wrapText(
    "We warmly ask for a partial upfront payment before we begin — it helps us dedicate our full focus and energy to your project from the very first day. We truly appreciate your trust in us.",
    88
  )
  const noteBoxH = 16 + noteLines.length * 11 + 10
  page.drawRectangle({
    x: 40, y: currentY - noteBoxH, width: width - 80, height: noteBoxH,
    color: rgb(0.98, 0.97, 1), borderColor: indigo, borderWidth: 0.4,
  })
  page.drawText("A NOTE FROM US", { x: 48, y: currentY - 10, size: 7, font: fontBold, color: indigo })
  noteLines.forEach((line, i) => {
    page.drawText(line, { x: 48, y: currentY - 22 - (i * 11), size: 8, font: fontRegular, color: gray })
  })
  currentY -= noteBoxH + 14

  // ── 04 POLICIES ──────────────────────────────────────────
  drawSectionTitle("04", "POLICIES")
  drawField("REVISION POLICY", revisionPolicy || "2 rounds of revisions included. Additional revisions will be billed separately.")
  drawField("FILE OWNERSHIP", fileOwnership || "All final files and assets transfer fully to the client upon receipt of complete payment.")
  drawField("CANCELLATION POLICY", cancellationPolicy || "If the project is cancelled after work has begun, the upfront payment is non-refundable.")

  // ── 05 DIGITAL SIGNATURES ────────────────────────────────
  currentY -= 8
  page.drawLine({ start: { x: 40, y: currentY }, end: { x: width - 40, y: currentY }, thickness: 0.5, color: lightGray })
  currentY -= 10
  drawSectionTitle("05", "DIGITAL SIGNATURES")

  const sigBoxH = 56
  // Client box
  page.drawRectangle({ x: 40, y: currentY - sigBoxH, width: 220, height: sigBoxH, color: bgLight, borderColor: indigo, borderWidth: 0.5 })
  page.drawText("CLIENT", { x: 44, y: currentY - 10, size: 7, font: fontBold, color: gray })
  page.drawText(signature || clientName, { x: 44, y: currentY - 28, size: 14, font: fontBold, color: indigo })
  page.drawText(clientName, { x: 44, y: currentY - 42, size: 7, font: fontRegular, color: gray })

  // Studio box
  page.drawRectangle({ x: width - 260, y: currentY - sigBoxH, width: 220, height: sigBoxH, color: bgLight, borderColor: indigo, borderWidth: 0.5 })
  page.drawText("XANIN XZ STUDIO", { x: width - 256, y: currentY - 10, size: 7, font: fontBold, color: gray })
  page.drawText("Yousuf Hasan", { x: width - 256, y: currentY - 28, size: 14, font: fontBold, color: indigo })
  page.drawText("Founder · XANIN XZ", { x: width - 256, y: currentY - 42, size: 7, font: fontRegular, color: gray })

  currentY -= sigBoxH + 14

  // Agreed date
  page.drawText(`Agreed on: ${date}`, { x: 40, y: currentY, size: 8, font: fontRegular, color: gray })
  currentY -= 24

  // ── STAMP AREA ───────────────────────────────────────────
  page.drawLine({ start: { x: 40, y: currentY }, end: { x: width - 40, y: currentY }, thickness: 0.5, color: lightGray })
  currentY -= 14

  page.drawText("For official use only · Stamp applied upon payment confirmation", {
    x: 40, y: currentY - 6, size: 7, font: fontRegular, color: lightGray
  })

  // Stamp box
  page.drawRectangle({
    x: width - 150, y: currentY - 52, width: 110, height: 62,
    color: rgb(0.98, 0.98, 0.98), borderColor: lightGray, borderWidth: 1,
  })
  page.drawText("OFFICIAL STAMP", { x: width - 142, y: currentY - 14, size: 6, font: fontBold, color: lightGray })
  page.drawText("XANIN XZ", { x: width - 136, y: currentY - 26, size: 8, font: fontBold, color: lightGray })
  page.drawText("[ RESERVED ]", { x: width - 140, y: currentY - 40, size: 7, font: fontRegular, color: lightGray })

  // ── FOOTER ───────────────────────────────────────────────
  page.drawRectangle({ x: 0, y: 0, width, height: 28, color: bgLight })
  page.drawText("XANIN LAB  ·  xaninxz.com  ·  xaninstudio@gmail.com", {
    x: 40, y: 10, size: 7, font: fontRegular, color: gray
  })
  page.drawText("Confidential · Digital Agreement", {
    x: width - 175, y: 10, size: 7, font: fontRegular, color: gray
  })
  page.drawRectangle({ x: 0, y: 0, width, height: 4, color: indigo })

  const pdfBytes = await pdfDoc.save()
  return pdfBytes
}

export function downloadPDF(pdfBytes, filename) {
  const blob = new Blob([pdfBytes], { type: "application/pdf" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}