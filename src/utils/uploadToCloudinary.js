const CLOUD_NAME = "dc5hs85xw"
const UPLOAD_PRESET = "xanin-lab"

export async function uploadPDFToCloudinary(pdfBytes, filename) {
  const blob = new Blob([pdfBytes], { type: "application/pdf" })
  const formData = new FormData()
  formData.append("file", blob, filename)
  formData.append("upload_preset", UPLOAD_PRESET)

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/raw/upload`,
    {
      method: "POST",
      body: formData,
    }
  )

  const data = await response.json()
  console.log("Cloudinary response:", data)

  if (data.secure_url) {
    return data.secure_url
  } else {
    console.error("Cloudinary upload failed", data)
    throw new Error("Upload failed")
  }
}

export async function uploadImageToCloudinary(file) {
  const formData = new FormData()
  formData.append("file", file)
  formData.append("upload_preset", UPLOAD_PRESET)
  
  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
    {
      method: "POST",
      body: formData,
    }
  )

  const data = await response.json()
  console.log("Cloudinary image upload response:", data)

  if (data.secure_url) {
    return data.secure_url
  } else {
    console.error("Cloudinary image upload failed", data)
    throw new Error("Image upload failed")
  }
}