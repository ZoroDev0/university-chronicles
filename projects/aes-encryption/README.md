# AES Encryption and Decryption

<!-- uc-header:start -->

<p align="center">
  <img src="https://img.shields.io/badge/College%20project-15131a?style=flat-square" alt="College project">
  <img src="https://img.shields.io/badge/Status-Runs%20locally-5b5650?style=flat-square" alt="Status: Runs locally">
  <img src="https://img.shields.io/badge/Python-30363d?style=flat-square" alt="Python">
  <img src="https://img.shields.io/badge/AES-30363d?style=flat-square" alt="AES">
  <img src="https://img.shields.io/badge/Sockets-30363d?style=flat-square" alt="Sockets">
</p>

<p align="center"><a href="../README.md">All projects</a></p>

<!-- uc-header:end -->


This project demonstrates the implementation of AES (Advanced Encryption Standard) encryption and decryption for secure communication between a client and a server. The project includes functionalities for encrypting and decrypting messages, benchmarking AES performance, and handling encrypted communication over a network.

<p align="center"><a href="https://chronicles-demos.vercel.app/aes-encryption/"><b>▶ Watch the demo video</b></a></p>

## Project Files

1. **aes.py**: Contains the core AES encryption and decryption functions.
2. **benchmark.py**: Measures and plots the encryption and decryption times for different message sizes.
3. **client.py**: Implements the client-side program to send encrypted messages to the server.
4. **server.py**: Implements the server-side program to receive and decrypt messages from the client.

## Requirements

- Python 3.x
- `pycryptodome` library for AES encryption
- `matplotlib` library for plotting the performance benchmark

You can install the required dependencies using pip:

```bash
pip install pycryptodome matplotlib
```

## How It Works

### 1. **AES Encryption & Decryption**

- **encrypt_message(message, secret_key)**: Encrypts the message with AES in CBC mode using a fresh random IV, then adds an **HMAC-SHA256 tag** over the IV and ciphertext (encrypt-then-MAC). Output: `IV (16 bytes) + ciphertext + tag (32 bytes)`.

- **decrypt_message(encrypted_message, secret_key)**: Checks the tag first. If even one bit was changed, or the key is wrong, it raises `ValueError` and never decrypts. Only a genuine message is decrypted with AES-CBC.

> **Why the tag matters:** AES-CBC on its own hides the text but does not stop someone in the middle from flipping bits in the ciphertext, which also flips bits in the decrypted text, and it can leak information through padding errors. The HMAC tag closes both holes.

- **send_message / recv_message**: TCP is a stream, so one `recv()` can return half a message or two messages stuck together. Each message is sent with a 4-byte length in front and read back whole.

### 2. **Benchmarking AES Performance**

- **benchmark_aes_performance()**: This function benchmarks the time taken for encryption and decryption for different message sizes (128, 256, 512, 1024, and 2048 bytes) and plots the results using `matplotlib`. It shows how the time varies with message size.

### 3. **Client-Server Communication**

- **client.py**: The client program connects to the server, takes input from the user, encrypts the message using AES, and sends the encrypted message to the server.
  
- **server.py**: The server listens for incoming encrypted messages from the client, decrypts them, and displays the decrypted message. After the communication ends, the server runs the AES performance benchmark.

## Usage

0. **Choose a key (optional)**: both sides read the shared key from the `AES_KEY` environment variable (16, 24 or 32 characters). Without it, a built-in demo key is used and a note is printed.
   ```bash
   export AES_KEY="use-a-32-character-secret-here!!"   # PowerShell: $env:AES_KEY = "..."
   ```

1. **Start the Server**: Run `server.py` to start the server.
   ```bash
   python server.py
   ```
   The server will listen for incoming connections on `127.0.0.1:5000`.

2. **Start the Client**: Run `client.py` to start the client.
   ```bash
   python client.py
   ```
   The client will connect to the server and prompt you to enter a message. The message will be encrypted using AES and sent to the server. A message that fails the tag check is reported as *Rejected* and the server keeps running.

3. **Benchmarking**: After the communication ends, the server will automatically run the performance benchmark, displaying the time taken for encryption and decryption for various message sizes.

## Example Output

### Client Output:
```
Enter 'exit' to quit.
Enter message: Hello, server!
Encrypted message: b'...'
```

### Server Output:
```
Server listening on 127.0.0.1:5000...
Connection established with ('127.0.0.1', 12345)
Encrypted message received: b'...'
Received message: Hello, server!
```

### Benchmark Plot:
A plot showing the encryption and decryption times for different message sizes will be displayed after the server finishes processing.
![image](https://github.com/user-attachments/assets/8449c953-f931-4d13-b286-43984279d7a5)


## Contributing

Feel free to fork the repository and submit pull requests. If you find any bugs or have suggestions for improvements, please open an issue on GitHub.

## 📜 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 📞 Contact

**Sasanka** - [@zorodev](https://www.linkedin.com/in/zorodev/)

- 🌐 Portfolio: [zorodev.in](https://zorodev.in/)
- 📸 Instagram: [@zorodev.exe](https://www.instagram.com/zorodev.exe)
- 💻 GitHub: [@ZoroDev0](https://github.com/ZoroDev0)

---

<p align="center">
  Made with ❤️ by <a href="https://zorodev.in/">Zoro</a>
</p>

<p align="center">
  ⭐ Star this repository if you found it helpful!
</p>

<!-- uc-footer:start -->

---

<p align="center"><a href="../README.md">← All projects</a> · <a href="../../README.md">University Chronicles</a> · Made by <a href="https://github.com/ZoroDev0">Zoro</a></p>

<!-- uc-footer:end -->
