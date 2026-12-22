const express = require("express");
const app = express();
const PORT = 9090;

const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");

const serviceAccount = require("./data.json");

initializeApp({
  credential: cert(serviceAccount),
});

app.use(express.json());

app.post("/send", async (req, res) => {
  try {
    const document = await db.collection("student").add(req.body);
    res.status(201).json({ id: document.id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const db = getFirestore();

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});