import hashlib  # SHA-256, used to derive the separate MAC key
import hmac  # HMAC-SHA256 tag and constant-time comparison
import os  # read the shared key from the environment
import struct  # 4-byte length prefix for network messages

from Crypto.Cipher import AES  # Import the AES cipher from the Crypto library
from Crypto.Util.Padding import pad, unpad  # Import functions for padding and unpadding messages

IV_SIZE = 16   # AES block size: the CBC initialisation vector
TAG_SIZE = 32  # HMAC-SHA256 tag length

DEFAULT_KEY = b'my_secret_key_16'  # demo key only: set AES_KEY for anything real


def load_key():
    """
    Returns the shared AES key. Both sides read it from the AES_KEY environment
    variable (16, 24 or 32 characters); without it the demo key is used.
    """
    value = os.environ.get("AES_KEY")
    if not value:
        print("Note: AES_KEY is not set, using the built-in demo key.")
        return DEFAULT_KEY
    key = value.encode()
    if len(key) not in (16, 24, 32):
        raise SystemExit("AES_KEY must be exactly 16, 24 or 32 characters long.")
    return key


def _mac_key(secret_key):
    # A different key for the MAC than for encryption, derived from the same secret.
    return hashlib.sha256(b"aes-demo-mac" + secret_key).digest()


# Function to encrypt a message
def encrypt_message(message, secret_key):
    """
    Encrypts a plaintext message with AES in CBC mode, then adds an HMAC-SHA256
    tag (encrypt-then-MAC) so any change to the message is detected.

    Args:
        message (str): The plaintext message to encrypt.
        secret_key (bytes): A 16, 24, or 32-byte secret key used for encryption.

    Returns:
        bytes: IV + ciphertext + 32-byte tag.
    """
    # A new random IV is created for every message by AES.new in CBC mode
    cipher = AES.new(secret_key, AES.MODE_CBC)

    # AES requires the input to be a multiple of the block size (16 bytes)
    ciphertext = cipher.encrypt(pad(message.encode(), AES.block_size))

    body = cipher.iv + ciphertext
    tag = hmac.new(_mac_key(secret_key), body, hashlib.sha256).digest()
    return body + tag


# Function to decrypt a message
def decrypt_message(encrypted_message, secret_key):
    """
    Checks the HMAC tag first and only then decrypts, so a tampered or forged
    message is rejected before AES ever sees it.

    Args:
        encrypted_message (bytes): IV + ciphertext + tag.
        secret_key (bytes): A 16, 24, or 32-byte secret key used for decryption.

    Returns:
        str: The decrypted plaintext message.

    Raises:
        ValueError: if the message was changed, is incomplete, or the key is wrong.
    """
    if len(encrypted_message) < IV_SIZE + AES.block_size + TAG_SIZE:
        raise ValueError("Message is too short to be valid.")

    body, tag = encrypted_message[:-TAG_SIZE], encrypted_message[-TAG_SIZE:]
    expected = hmac.new(_mac_key(secret_key), body, hashlib.sha256).digest()
    if not hmac.compare_digest(tag, expected):
        raise ValueError("Message was changed in transit or the key is wrong.")

    iv, ciphertext = body[:IV_SIZE], body[IV_SIZE:]
    cipher = AES.new(secret_key, AES.MODE_CBC, iv)
    return unpad(cipher.decrypt(ciphertext), AES.block_size).decode()


# --- Sending whole messages over TCP ---
# TCP is a stream: one recv() can return half a message or two messages glued
# together. Each message is therefore sent with its length in front.

MAX_MESSAGE = 1024 * 1024  # refuse anything larger than 1 MB


def send_message(sock, data):
    sock.sendall(struct.pack("!I", len(data)) + data)


def _recv_exact(sock, size):
    chunks = []
    while size:
        chunk = sock.recv(size)
        if not chunk:
            return None  # connection closed
        chunks.append(chunk)
        size -= len(chunk)
    return b"".join(chunks)


def recv_message(sock):
    """Returns the next whole message, or None when the other side has closed."""
    header = _recv_exact(sock, 4)
    if header is None:
        return None
    (length,) = struct.unpack("!I", header)
    if length > MAX_MESSAGE:
        raise ValueError(f"Message of {length} bytes is larger than allowed.")
    return _recv_exact(sock, length)
