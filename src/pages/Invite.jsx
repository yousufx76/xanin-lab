import { useEffect, useState } from "react"
import { db, auth } from "../firebase"
import { doc, getDoc, updateDoc, setDoc, addDoc, collection } from "firebase/firestore"
import { useParams, useNavigate } from "react-router-dom"
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth"
import { motion, AnimatePresence } from "framer-motion"
import emailjs from "@emailjs/browser"

import xenaFocused from "../assets/focused.png"
import xenaHappy from "../assets/welcome.png"
import xenaDisappointed from "../assets/disappointed.png"
import xenaCelebrate from "../assets/celebrate.png"
import xenaWorried from "../assets/worried.png"

import { generateAgreementPDF, downloadPDF } from "../utils/generatePDF"
import { uploadPDFToCloudinary } from "../utils/uploadToCloudinary"

const MAJOR_FIELDS = ["description", "deliverables", "timeline", "price"]

export default function Invite() {
  const { inviteId } = useParams()
  const navigate = useNavigate()
  const [invite, setInvite] = useState(null)
  const [loading, setLoading] = useState(true)
  const [step, setStep] = useState(0)
  const [declined, setDeclined] = useState(false)
  const [declinedField, setDeclinedField] = useState("")
  const [completed, setCompleted] = useState(false)
  const [signature, setSignature] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [authError, setAuthError] = useState("")
  const [isRegister, setIsRegister] = useState(true)
  const [alreadyConfirmed, setAlreadyConfirmed] = useState(false)

  useEffect(() => { fetchInvite() }, [])

  async function fetchInvite() {
    try {
      const snap = await getDoc(doc(db, "invites", inviteId))
      if (!snap.exists()) { setLoading(false); return }
      const data = { id: snap.id, ...snap.data() }
      setInvite(data)
      if (data.status === "confirmed") setAlreadyConfirmed(true)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const steps = invite ? [
    {
      id: "welcome",
      mood: xenaHappy,
      xena: `Hey ${invite.clientName}~ I'm XENA, your guide inside XANIN LAB! Master Kaizo has prepared your agreement personally. Let me walk you through everything step by step!`,
      type: "info",
      btnText: "Let's go →",
    },
    {
      id: "description",
      mood: xenaFocused,
      xena: `Here's a description of what Master Kaizo will be building for you.`,
      label: "Project Description",
      value: invite.description || invite.workType,
      type: "confirm",
      major: true,
    },
    {
      id: "deliverables",
      mood: xenaFocused,
      xena: `Here's exactly what you'll receive when the project is complete.`,
      label: "Deliverables",
      value: Array.isArray(invite.deliverables) ? invite.deliverables.join(", ") : invite.deliverables,
      type: "confirm",
      major: true,
    },
    {
      id: "timeline",
      mood: xenaFocused,
      xena: `This is the estimated timeline for your project. Please confirm you're okay with this!`,
      label: "Timeline",
      value: invite.timeline,
      type: "confirm",
      major: true,
    },
    {
      id: "price",
      mood: xenaFocused,
      xena: `Here's the agreed price for the full project. Everything is as discussed.`,
      label: "Project Price",
      value: invite.price,
      type: "confirm",
      major: true,
    },
    {
      id: "payment",
      mood: xenaFocused,
      xena: `Here are the payment terms for this project.`,
      label: "Payment Terms",
      value: invite.paymentTerms || "50% upfront payment required to begin. Remaining 50% due upon project delivery.",
      type: "confirm",
      major: false,
    },
    {
      id: "revisions",
      mood: xenaFocused,
      xena: `Here's our revision policy. Please read carefully!`,
      label: "Revision Policy",
      value: invite.revisionPolicy || "2 rounds of revisions included. Additional revisions will be billed separately.",
      type: "confirm",
      major: false,
    },
    {
      id: "ownership",
      mood: xenaFocused,
      xena: `Here's how ownership of the final files works.`,
      label: "File Ownership",
      value: invite.fileOwnership || "All final files and assets transfer fully to the client upon receipt of complete payment.",
      type: "confirm",
      major: false,
    },
    {
      id: "cancellation",
      mood: xenaWorried,
      xena: `And finally — our cancellation policy. Hopefully we won't need this!`,
      label: "Cancellation Policy",
      value: invite.cancellationPolicy || "If the project is cancelled after work has begun, the upfront payment is non-refundable.",
      type: "confirm",
      major: false,
    },
    {
      id: "signature",
      mood: xenaCelebrate,
      xena: `Amazing ${invite.clientName}! You've reviewed everything. Now please sign below to confirm this agreement. Just type your full name as your digital signature.`,
      type: "signature",
    },
    {
      id: "account",
      mood: xenaCelebrate,
      xena: `Perfect signature! Now let's create your XANIN LAB account so you can track your project anytime.`,
      type: "auth",
    },
  ] : []

  const currentStep = steps[step]

  function handleConfirm() {
    if (step < steps.length - 1) setStep((s) => s + 1)
  }

  function handleDecline(fieldId, major) {
    if (major) {
      setDeclinedField(fieldId)
      setDeclined(true)
      updateDoc(doc(db, "invites", inviteId), { status: "declined", declinedField: fieldId })
    } else {
      setStep((s) => s + 1)
    }
  }

  async function handleAuth() {
    setAuthError("")
    try {
      let userCredential
      if (isRegister) {
        userCredential = await createUserWithEmailAndPassword(auth, email, password)
      } else {
        userCredential = await signInWithEmailAndPassword(auth, email, password)
      }
      const user = userCredential.user

      await updateDoc(doc(db, "invites", inviteId), {
        status: "confirmed",
        clientEmail: user.email,
        signature,
      })
      await setDoc(doc(db, "clients", user.email), {
        email: user.email,
        name: invite.clientName,
        inviteId,
        joinedAt: new Date().toISOString(),
      })
      await addDoc(collection(db, "projects"), {
        title: invite.title || invite.description || invite.workType,
        type: invite.workType,
        clientEmail: user.email,
        clientName: invite.clientName,
        deliverables: invite.deliverables,
        timeline: invite.timeline,
        price: invite.price,
        signature,
        assignedTo: [],
        status: "Queued",
        progress: 0,
        approved: false,
        tag: "",
        createdAt: new Date().toISOString(),
      })

      const pdfBytes = await generateAgreementPDF({
        clientName: invite.clientName,
        projectTitle: invite.title || invite.description || invite.workType,
        projectType: invite.workType,
        deliverables: invite.deliverables,
        timeline: invite.timeline,
        price: invite.price,
        paymentTerms: invite.paymentTerms,
        revisionPolicy: invite.revisionPolicy,
        fileOwnership: invite.fileOwnership,
        cancellationPolicy: invite.cancellationPolicy,
        signature,
        date: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
      })
      downloadPDF(pdfBytes, `XANIN-LAB-Agreement-${invite.clientName}.pdf`)

      try {
        const pdfUrl = await uploadPDFToCloudinary(pdfBytes, `XANIN-LAB-Agreement-${invite.clientName}-${Date.now()}.pdf`)
        await updateDoc(doc(db, "invites", inviteId), { agreementUrl: pdfUrl })
        await updateDoc(doc(db, "clients", user.email), { agreementUrl: pdfUrl })
        
        // Save to client's documents subcollection
        await addDoc(collection(db, "clients", user.email, "documents"), {
          title: "Project Agreement",
          docUrl: pdfUrl,
          type: "project_approved",
          projectId: null,
          projectTitle: invite.title || invite.description || invite.workType,
          createdAt: new Date().toISOString(),
        })
      } catch (err) {
        console.error("PDF upload failed silently", err)
      }

      try {
        await emailjs.send("service_ep5jaa4", "template_ejnvi7c", {
          client_name: invite.clientName,
          client_email: user.email,
          project_title: invite.title || invite.description || invite.workType,
          project_type: invite.workType,
          price: invite.price,
          timeline: invite.timeline,
          signature,
          date: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
        }, "-rhJrazvlkrOPb0Lb")
      } catch (err) {
        console.error("Email failed silently", err)
      }

      setCompleted(true)

      // Discord webhook notification
      try {
        await fetch("https://discord.com/api/webhooks/1511519620777902142/ZTATaJ6b1tJOk6f5Ul9HzPbknBxOJlAru5O4o9U9_QbjCdWY9rLnb1Vna_9ZApv0FTRo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content: "🔔 **New Invite Confirmed!**",
            embeds: [{
              color: 0x6366f1,
              fields: [
                { name: "👤 Client", value: invite.clientName, inline: true },
                { name: "📧 Email", value: user.email, inline: true },
                { name: "📁 Project", value: invite.title || invite.description || invite.workType, inline: false },
                { name: "💰 Price", value: invite.price || "—", inline: true },
                { name: "⏱ Timeline", value: invite.timeline || "—", inline: true },
              ],
              timestamp: new Date().toISOString(),
              footer: { text: "XANIN LAB • Invite System" }
            }]
          })
        })
      } catch (err) { 
        console.error("Discord notify failed", err) 
      }

    } catch (err) {
      const code = err.code
      if (code === "auth/email-already-in-use") {
        setAuthError("Looks like you already have an account. Try signing in instead!")
        setIsRegister(false)
      } else if (code === "auth/weak-password") {
        setAuthError("Password needs to be at least 6 characters.")
      } else if (code === "auth/invalid-email") {
        setAuthError("That email doesn't look right. Double check it!")
      } else if (code === "auth/user-not-found") {
        setAuthError("Couldn't find that account. Did you register yet?")
      } else if (code === "auth/wrong-password") {
        setAuthError("Wrong password. Try again!")
      } else {
        setAuthError("Something went wrong. Please try again!")
        console.error(err)
      }
    }
  }

  // ── LOADING ──────────────────────────────────────────────
  if (loading) return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex items-center justify-center">
      <div className="text-center">
        <img src={xenaFocused} className="w-16 h-16 rounded-full mx-auto mb-4 animate-pulse" />
        <p className="text-sm text-lab-muted">Loading your invite...</p>
      </div>
    </div>
  )

  // ── NOT FOUND ─────────────────────────────────────────────
  if (!invite) return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex items-center justify-center">
      <div className="text-center">
        <p className="text-lab-muted text-sm">Invite not found.</p>
      </div>
    </div>
  )

  // ── ALREADY CONFIRMED ─────────────────────────────────────
  if (alreadyConfirmed) return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex flex-col items-center justify-center px-6 text-center">
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
        <img src={xenaHappy} className="w-24 h-24 rounded-full mx-auto mb-6 border-2 border-[#6366f1]/30" />
        <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-3">Already Confirmed</p>
        <h2 className="text-3xl font-bold text-lab-text dark:text-lab-dark-text mb-3">
          Hey {invite?.clientName}!
        </h2>
        <p className="text-lab-muted max-w-md mx-auto mb-8 leading-relaxed text-sm">
          You've already confirmed your agreement. Your project is waiting for you inside XANIN LAB.
        </p>
        <button
          onClick={() => navigate("/login")}
          className="bg-[#6366f1] hover:bg-[#5254cc] text-white text-sm font-semibold px-8 py-3 rounded-xl transition-all duration-200">
          Enter the Lab →
        </button>
      </motion.div>
    </div>
  )

  // ── DECLINED ──────────────────────────────────────────────
  if (declined) return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex flex-col items-center justify-center px-6 text-center">
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
        <img src={xenaDisappointed} className="w-24 h-24 rounded-full mx-auto mb-6 border-2 border-lab-border dark:border-lab-dark-border" />
        <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-3">Noted</p>
        <h2 className="text-2xl font-bold text-lab-text dark:text-lab-dark-text mb-3">No worries, {invite.clientName}.</h2>
        <p className="text-lab-muted max-w-md mx-auto leading-relaxed text-sm">
          Your concern has been noted and Master Kaizo has been notified. He'll reach out to sort things out soon.
        </p>
      </motion.div>
    </div>
  )

  // ── COMPLETED ─────────────────────────────────────────────
  if (completed) return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex flex-col items-center justify-center px-6 text-center">
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
        <img src={xenaCelebrate} className="w-24 h-24 rounded-full mx-auto mb-6 border-2 border-[#6366f1]/30" />
        <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-3">Agreement Confirmed</p>
        <h2 className="text-3xl font-bold text-lab-text dark:text-lab-dark-text mb-3">
          Welcome, {invite.clientName}!
        </h2>
        <p className="text-lab-muted max-w-md mx-auto mb-6 leading-relaxed text-sm">
          Your agreement is signed and confirmed. Master Kaizo has been notified!
        </p>

        <div className="rounded-2xl p-4 mb-6 max-w-md mx-auto bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
          <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-1">PDF Downloaded</p>
          <p className="text-lab-muted text-sm">Your agreement copy has been saved to your device. Keep it safe!</p>
        </div>

        <button
          onClick={() => {
            generateAgreementPDF({
              clientName: invite.clientName,
              projectTitle: invite.title || invite.description || invite.workType,
              projectType: invite.workType,
              deliverables: invite.deliverables,
              timeline: invite.timeline,
              price: invite.price,
              paymentTerms: invite.paymentTerms,
              revisionPolicy: invite.revisionPolicy,
              fileOwnership: invite.fileOwnership,
              cancellationPolicy: invite.cancellationPolicy,
              signature,
              date: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
            }).then((bytes) => downloadPDF(bytes, `XANIN-LAB-Agreement-${invite.clientName}.pdf`))
          }}
          className="text-xs text-lab-muted hover:text-[#6366f1] transition-colors mb-6 block mx-auto bg-transparent border-none cursor-pointer"
        >
          Didn't download? Click here →
        </button>

        <button
          onClick={() => navigate("/dashboard")}
          className="bg-[#6366f1] hover:bg-[#5254cc] text-white text-sm font-semibold px-8 py-3 rounded-xl transition-all duration-200">
          Enter the Lab →
        </button>
      </motion.div>
    </div>
  )

  // ── MAIN FLOW ─────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex flex-col items-center justify-center px-4 sm:px-6 py-10">

      {/* Progress Bar */}
      <div className="w-full max-w-lg mb-8">
        <div className="flex justify-between mb-2">
          <span className="text-xs text-lab-muted">Step {step + 1} of {steps.length}</span>
          <span className="text-xs font-semibold text-[#6366f1]">{Math.round(((step + 1) / steps.length) * 100)}%</span>
        </div>
        <div className="w-full rounded-full h-1.5 bg-lab-border dark:bg-lab-dark-border">
          <motion.div
            className="h-1.5 rounded-full bg-[#6366f1]"
            animate={{ width: `${((step + 1) / steps.length) * 100}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </div>

      {/* Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.3 }}
          className="w-full max-w-lg rounded-2xl p-6 sm:p-8 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border"
        >
          {/* XENA Header */}
          <div className="flex items-center gap-4 mb-6">
            <motion.img
              key={currentStep?.mood}
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              src={currentStep?.mood}
              alt="XENA"
              className="w-12 h-12 rounded-full flex-shrink-0 border-2 border-[#6366f1]/30"
            />
            <div>
              <p className="text-xs font-semibold text-[#6366f1] uppercase tracking-wider">XENA</p>
              <p className="text-xs text-lab-muted">XANIN LAB Guide</p>
            </div>
          </div>

          {/* XENA Message */}
          <p className="text-lab-text dark:text-lab-dark-text leading-relaxed mb-6 text-base">
            {currentStep?.xena}
          </p>

          {/* INFO step */}
          {currentStep?.type === "info" && (
            <button
              onClick={handleConfirm}
              className="w-full bg-[#6366f1] hover:bg-[#5254cc] text-white text-sm font-semibold py-3 rounded-xl transition-all duration-200">
              {currentStep.btnText}
            </button>
          )}

          {/* CONFIRM step */}
          {currentStep?.type === "confirm" && (
            <div>
              <div className="rounded-xl p-4 mb-5 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">{currentStep.label}</p>
                <p className="text-lab-text dark:text-lab-dark-text text-sm font-medium leading-relaxed">{currentStep.value}</p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleConfirm}
                  className="flex-1 bg-[#6366f1] hover:bg-[#5254cc] text-white text-sm font-semibold py-3 rounded-xl transition-all duration-200">
                  Confirm
                </button>
                <button
                  onClick={() => handleDecline(currentStep.id, currentStep.major)}
                  className="px-5 text-sm font-semibold py-3 rounded-xl transition-all duration-200 text-lab-muted hover:text-red-500 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                  Decline
                </button>
              </div>
              {!currentStep.major && (
                <p className="text-xs text-center text-lab-muted mt-3">
                  Declining this won't stop the process.
                </p>
              )}
            </div>
          )}

          {/* SIGNATURE step */}
          {currentStep?.type === "signature" && (
            <div>
              <input
                type="text"
                placeholder="Type your full name as signature..."
                value={signature}
                onChange={(e) => setSignature(e.target.value)}
                className="w-full rounded-xl px-4 py-3 text-lab-text dark:text-lab-dark-text placeholder-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1] transition mb-4"
                style={{ fontFamily: "cursive", fontSize: "1.1rem" }}
              />
              <button
                onClick={() => { if (signature.trim()) handleConfirm() }}
                disabled={!signature.trim()}
                className="w-full bg-[#6366f1] hover:bg-[#5254cc] disabled:opacity-40 text-white text-sm font-semibold py-3 rounded-xl transition-all duration-200">
                Sign & Continue →
              </button>
            </div>
          )}

          {/* AUTH step */}
          {currentStep?.type === "auth" && (
            <div>
              {/* Google Button */}
              <button
                onClick={async () => {
                  try {
                    const { signInWithPopup } = await import("firebase/auth")
                    const { googleProvider } = await import("../firebase")
                    const result = await signInWithPopup(auth, googleProvider)
                    const user = result.user
                    await updateDoc(doc(db, "invites", inviteId), { status: "confirmed", clientEmail: user.email, signature })
                    await setDoc(doc(db, "clients", user.email), {
                      email: user.email,
                      clientName: invite.clientName,
                      pfp: user.photoURL || "",
                      inviteId,
                      joinedAt: new Date().toISOString(),
                    })
                    await addDoc(collection(db, "projects"), {
                      title: invite.title || invite.description || invite.workType,
                      type: invite.workType,
                      clientEmail: user.email,
                      clientName: invite.clientName,
                      deliverables: invite.deliverables,
                      timeline: invite.timeline,
                      price: invite.price,
                      signature,
                      assignedTo: [],
                      status: "Queued",
                      progress: 0,
                      approved: false,
                      tag: "",
                      createdAt: new Date().toISOString(),
                    })
                    const pdfBytes = await generateAgreementPDF({
                      clientName: invite.clientName,
                      projectTitle: invite.title || invite.description || invite.workType,
                      projectType: invite.workType,
                      deliverables: invite.deliverables,
                      timeline: invite.timeline,
                      price: invite.price,
                      paymentTerms: invite.paymentTerms,
                      revisionPolicy: invite.revisionPolicy,
                      fileOwnership: invite.fileOwnership,
                      cancellationPolicy: invite.cancellationPolicy,
                      signature,
                      date: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
                    })
                    downloadPDF(pdfBytes, `XANIN-XZ-Agreement-${invite.clientName}.pdf`)
                    
                    // Discord webhook notification for Google sign-in
                    try {
                      await fetch("https://discord.com/api/webhooks/1511519620777902142/ZTATaJ6b1tJOk6f5Ul9HzPbknBxOJlAru5O4o9U9_QbjCdWY9rLnb1Vna_9ZApv0FTRo", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          content: "🔔 **New Invite Confirmed!**",
                          embeds: [{
                            color: 0x6366f1,
                            fields: [
                              { name: "👤 Client", value: invite.clientName, inline: true },
                              { name: "📧 Email", value: user.email, inline: true },
                              { name: "📁 Project", value: invite.title || invite.description || invite.workType, inline: false },
                              { name: "💰 Price", value: invite.price || "—", inline: true },
                              { name: "⏱ Timeline", value: invite.timeline || "—", inline: true },
                            ],
                            timestamp: new Date().toISOString(),
                            footer: { text: "XANIN LAB • Invite System (Google)" }
                          }]
                        })
                      })
                    } catch (err) { 
                      console.error("Discord notify failed", err) 
                    }
                    
                    setCompleted(true)
                  } catch (err) {
                    setAuthError("Google sign-in failed. Try email instead!")
                  }
                }}
                className="w-full flex items-center justify-center gap-3 text-sm font-medium py-3 rounded-xl transition-all duration-200 text-lab-text dark:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/30 mb-3">
                <svg width="16" height="16" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Continue with Google
              </button>

              {/* Divider */}
              <div className="flex items-center gap-3 my-4">
                <div className="flex-1 h-px bg-lab-border dark:bg-lab-dark-border" />
                <p className="text-xs text-lab-muted uppercase tracking-wider">or</p>
                <div className="flex-1 h-px bg-lab-border dark:bg-lab-dark-border" />
              </div>

              {/* Email / Password */}
              <div className="flex flex-col gap-3 mb-4">
                <input
                  type="email"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl px-4 py-3 text-lab-text dark:text-lab-dark-text placeholder-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1] transition text-sm"
                />
                <input
                  type="password"
                  placeholder="Password (min 6 characters)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl px-4 py-3 text-lab-text dark:text-lab-dark-text placeholder-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1] transition text-sm"
                />
              </div>

              {authError && (
                <div className="rounded-xl px-4 py-3 mb-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20">
                  <p className="text-red-600 dark:text-red-400 text-sm">{authError}</p>
                </div>
              )}

              <button
                onClick={handleAuth}
                className="w-full bg-[#6366f1] hover:bg-[#5254cc] text-white text-sm font-semibold py-3 rounded-xl transition-all duration-200 mb-4">
                {isRegister ? "Create Account & Enter Lab" : "Sign In & Enter Lab"}
              </button>

              <p className="text-center text-lab-muted text-sm">
                {isRegister ? "Already have an account?" : "New here?"}{" "}
                <button
                  onClick={() => setIsRegister(!isRegister)}
                  className="text-[#6366f1] hover:text-indigo-400 transition bg-transparent border-none cursor-pointer font-medium">
                  {isRegister ? "Sign In" : "Register"}
                </button>
              </p>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}