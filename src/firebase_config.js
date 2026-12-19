// ===== Ρυθμίσεις Firebase (ένα σημείο για όλη την εφαρμογή) =====
// Τα στοιχεία αυτά ΔΕΝ είναι μυστικά: είναι δημόσια αναγνωριστικά του web app και μπαίνουν σε κάθε
// εφαρμογή Firebase. Η ασφάλεια έρχεται από τα Security Rules και τους εξουσιοδοτημένους τομείς.
// Τα αντιγράφεις από: Firebase Console → ⚙ Project settings → Your apps → Web app → SDK setup → Config.
// Το αρχείο ΔΕΝ μπαίνει ακόμη στο build· θα το συνδέσει η δουλειά για τους λογαριασμούς (Firebase Auth).
var FIREBASE_CONFIG = {
  apiKey: "AIzaSyDW-uGFsT5T9ZQ31uO-A93auvAM5CbOiDc",
  authDomain: "checkair.firebaseapp.com",
  projectId: "checkair",
  storageBucket: "checkair.firebasestorage.app",
  messagingSenderId: "425385997393",
  appId: "1:425385997393:web:26fd44d3a41f2bf2deb470"
};
// Η κανονική διεύθυνση της εφαρμογής μετά τη μεταφορά (π.χ. "https://checkair.gr/").
var APP_HOME = "https://ΣΥΜΠΛΗΡΩΣΕ/";
// Κλειστό μέχρι να εγκρίνει ο ιδιοκτήτης: όσο είναι false, η εφαρμογή δεν συνδέεται στο Firebase.
var FIREBASE_READY = false;
