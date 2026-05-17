import { initializeApp } from "firebase/app"
import { getAuth } from "firebase/auth"
import { getFirestore } from "firebase/firestore"

const firebaseConfig = {
    apiKey: "AIzaSyBvvIHyzl1QK9PfAHXg1g90VKn_GSIGbYs",
    authDomain: "xanin-lab.firebaseapp.com",
    projectId: "xanin-lab",
    storageBucket: "xanin-lab.firebasestorage.app",
    messagingSenderId: "418102212419",
    appId: "1:418102212419:web:7ecc149ec86f9a0487a1f6",
    measurementId: "G-CSVTLJQV5D"
}

const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getFirestore(app)
export { firebaseConfig } // ← export config so TeamTab can use it for secondary app
import { GoogleAuthProvider } from "firebase/auth"
export const googleProvider = new GoogleAuthProvider()