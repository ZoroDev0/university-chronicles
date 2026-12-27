import socket
from aes import encrypt_message, load_key, send_message

# Function to send encrypted messages
def client_program():
    host = '127.0.0.1'  # Server's IP
    port = 5000          # Port to connect to
    secret_key = load_key()  # AES secret key (AES_KEY environment variable)

    client_socket = socket.socket()  # Create socket object
    try:
        client_socket.connect((host, port))  # Connect to the server
    except ConnectionRefusedError:
        print("Could not connect. Start server.py first, then run the client.")
        return

    print("Enter 'exit' to quit.")

    try:
        while True:
            # Input message from the user
            message = input("Enter message: ")
            if message.lower() == 'exit':
                print("Exiting...")
                break

            # Encrypt the message
            encrypted_message = encrypt_message(message, secret_key)

            # Display encrypted message in client terminal
            print(f"Encrypted message: {encrypted_message}")

            # Send the whole encrypted message
            send_message(client_socket, encrypted_message)

    except (KeyboardInterrupt, EOFError):
        print("\nClient exiting...")

    finally:
        client_socket.close()  # Close the connection
        print("Client closed.")

if __name__ == '__main__':
    client_program()
