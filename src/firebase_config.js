// ===== Ρυθμίσεις Firebase (ένα σημείο για όλη την εφαρμογή) =====
// Τα στοιχεία αυτά ΔΕΝ είναι μυστικά: είναι δημόσια αναγνωριστικά του web app και μπαίνουν σε κάθε
// εφαρμογή Firebase. Η ασφάλεια έρχεται από τα Security Rules και τους εξουσιοδοτημένους τομείς.
// Τα αντιγράφεις από: Firebase Console → ⚙ Project settings → Your apps → Web app → SDK setup → Config.
// Μέχρι να συμπληρωθούν, FIREBASE_READY = false και τίποτα δεν συνδέεται στο Firebase.
// Το αρχείο ΔΕΝ μπαίνει ακόμη στο build· θα το συνδέσει η δουλειά για τους λογαριασμούς (Firebase Auth).
var FIREBASE_CONFIG = {
  apiKey: "ΣΥΜΠΛΗΡΩΣΕ",
  authDomain: "ΣΥΜΠΛΗΡΩΣΕ.firebaseapp.com",
  projectId: "ΣΥΜΠΛΗΡΩΣΕ",
  storageBucket: "ΣΥΜΠΛΗΡΩΣΕ.firebasestorage.app",
  messagingSenderId: "ΣΥΜΠΛΗΡΩΣΕ",
  appId: "ΣΥΜΠΛΗΡΩΣΕ"
};
// Η κανονική διεύθυνση της εφαρμογής μετά τη μεταφορά (π.χ. "https://checkair.gr/").
var APP_HOME = "https://ΣΥΜΠΛΗΡΩΣΕ/";
var FIREBASE_READY = !/ΣΥΜΠΛΗΡΩΣΕ/.test(FIREBASE_CONFIG.projectId + FIREBASE_CONFIG.apiKey);
