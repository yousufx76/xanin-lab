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
  const page = pdfDoc.addPage([595, 842]) // A4
  const { width, height } = page.getSize()

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)

  const indigo = rgb(0.388, 0.4, 0.945)
  const black = rgb(0, 0, 0)
  const gray = rgb(0.4, 0.4, 0.4)
  const lightGray = rgb(0.9, 0.9, 0.9)

  // Background
  page.drawRectangle({
    x: 0, y: 0,
    width, height,
    color: rgb(1, 1, 1),
  })

  // Top accent bar
  page.drawRectangle({
    x: 0, y: height - 8,
    width, height: 8,
    color: indigo,
  })

  // Header area
  page.drawRectangle({
    x: 0, y: height - 80,
    width, height: 72,
    color: rgb(0.97, 0.97, 1),
  })

  // Studio name
  page.drawText("XANIN XZ", {
    x: 40, y: height - 45,
    size: 22,
    font: fontBold,
    color: indigo,
  })

  page.drawText("CREATIVE STUDIO · CLIENT AGREEMENT", {
    x: 40, y: height - 65,
    size: 9,
    font: fontRegular,
    color: gray,
  })

  // Date top right
  page.drawText(`Date: ${date}`, {
    x: width - 160, y: height - 50,
    size: 9,
    font: fontRegular,
    color: gray,
  })

  // Divider
  page.drawLine({
    start: { x: 40, y: height - 90 },
    end: { x: width - 40, y: height - 90 },
    thickness: 0.5,
    color: lightGray,
  })

  // Helper functions
  let currentY = height - 115

  function drawSectionTitle(text) {
    page.drawRectangle({
      x: 40, y: currentY - 4,
      width: width - 80, height: 20,
      color: rgb(0.95, 0.95, 1),
    })
    page.drawText(text, {
      x: 44, y: currentY,
      size: 9,
      font: fontBold,
      color: indigo,
    })
    currentY -= 28
  }

  function drawField(label, value) {
    page.drawText(label, {
      x: 40, y: currentY,
      size: 8,
      font: fontBold,
      color: gray,
    })
    currentY -= 14

    const lines = wrapText(value || "—", 80)
    lines.forEach((line) => {
      page.drawText(line, {
        x: 40, y: currentY,
        size: 10,
        font: fontRegular,
        color: black,
      })
      currentY -= 14
    })
    currentY -= 6
  }

  function wrapText(text, maxChars) {
    const words = text.split(" ")
    const lines = []
    let current = ""
    words.forEach((word) => {
      if ((current + word).length > maxChars) {
        lines.push(current.trim())
        current = word + " "
      } else {
        current += word + " "
      }
    })
    if (current.trim()) lines.push(current.trim())
    return lines
  }

  // CLIENT DETAILS
  drawSectionTitle("01 · CLIENT DETAILS")
  drawField("CLIENT NAME", clientName)

  // PROJECT DETAILS
  drawSectionTitle("02 · PROJECT DETAILS")
  drawField("PROJECT TITLE", projectTitle)
  drawField("PROJECT TYPE", projectType)
  drawField("DELIVERABLES", Array.isArray(deliverables) ? deliverables.join(", ") : deliverables)
  drawField("TIMELINE", timeline)

  // FINANCIAL TERMS
  drawSectionTitle("03 · FINANCIAL TERMS")
  drawField("PROJECT PRICE", price)
  drawField("PAYMENT TERMS", paymentTerms || "50% upfront payment required to begin. Remaining 50% due upon project delivery.")

  // POLICIES
  drawSectionTitle("04 · POLICIES")
  drawField("REVISION POLICY", revisionPolicy || "2 rounds of revisions included. Additional revisions will be billed separately.")
  drawField("FILE OWNERSHIP", fileOwnership || "All final files and assets transfer fully to the client upon receipt of complete payment.")
  drawField("CANCELLATION POLICY", cancellationPolicy || "If the project is cancelled after work has begun, the upfront payment is non-refundable.")

  // SIGNATURE SECTION
  currentY -= 10
  page.drawLine({
    start: { x: 40, y: currentY },
    end: { x: width - 40, y: currentY },
    thickness: 0.5,
    color: lightGray,
  })
  currentY -= 25

  drawSectionTitle("05 · SIGNATURES")

  // Client signature box
  page.drawRectangle({
    x: 40, y: currentY - 40,
    width: 220, height: 50,
    color: rgb(0.97, 0.97, 1),
    borderColor: indigo,
    borderWidth: 0.5,
  })

  page.drawText("CLIENT SIGNATURE", {
    x: 44, y: currentY - 10,
    size: 7,
    font: fontBold,
    color: gray,
  })

  page.drawText(signature, {
    x: 44, y: currentY - 28,
    size: 13,
    font: fontBold,
    color: indigo,
  })

  // Studio signature box
  page.drawRectangle({
    x: width - 260, y: currentY - 40,
    width: 220, height: 50,
    color: rgb(0.97, 0.97, 1),
    borderColor: indigo,
    borderWidth: 0.5,
  })

  page.drawText("YOUSUF HASAN · XANIN XZ", {
    x: width - 256, y: currentY - 10,
    size: 7,
    font: fontBold,
    color: gray,
  })

  page.drawText("Yousuf Hasan", {
    x: width - 256, y: currentY - 28,
    size: 13,
    font: fontBold,
    color: indigo,
  })

  currentY -= 60

  // Date line
  page.drawText(`Agreed on: ${date}`, {
    x: 40, y: currentY,
    size: 8,
    font: fontRegular,
    color: gray,
  })

  // Footer
  page.drawRectangle({
    x: 0, y: 0,
    width, height: 30,
    color: rgb(0.97, 0.97, 1),
  })

  page.drawText("XANIN LAB · xanin-xz.vercel.app · xaninstudio@gmail.com", {
    x: 40, y: 10,
    size: 7,
    font: fontRegular,
    color: gray,
  })

  page.drawText("This is a legally binding digital agreement.", {
    x: width - 220, y: 10,
    size: 7,
    font: fontRegular,
    color: gray,
  })

  // Bottom accent
  page.drawRectangle({
    x: 0, y: 0,
    width, height: 4,
    color: indigo,
  })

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