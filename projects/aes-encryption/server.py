import socket
from aes import decrypt_message, load_key, recv_message
from benchmark import benchmark_aes_performance  # Import the benchmarking function

def server_program():
    host = '127.0.0.1'  # Localhost
    port = 5000         # Port to bind to
    secret_key = load_key()  # AES secret key (AES_KEY environment variable)

    server_socket = socket.socket()  # Create socket object
    server_socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)  # restart without waiting
    server_socket.bind((host, port))  # Bind to IP and port
    server_socket.listen(1)           # Listen for one connection

    print(f"Server listening on {host}:{port}...")

    conn = None
    try:
        conn, address = server_socket.accept()  # Accept incoming connection
        print(f"Connection established with {address}")

        while True:
            # Receive one whole encrypted message from the client
            encrypted_message = recv_message(conn)
            if encrypted_message is None:
                print("Connection closed by client.")
                break

            # Display encrypted message in server terminal
            print(f"Encrypted message received: {encrypted_message}")

            # Decrypt the message; a bad one is reported instead of stopping the server
            try:
                decrypted_message = decrypt_message(encrypted_message, secret_key)
            except (ValueError, UnicodeDecodeError) as error:
                print(f"Rejected message: {error}")
                continue
            print(f"Received message: {decrypted_message}")

    except KeyboardInterrupt:
        print("\nServer shutting down...")

    finally:
        if conn is not None:
            conn.close()  # Close the connection
        server_socket.close()  # Close the server socket
        print("Server closed.")

    # Run the benchmark after the server is closed
    print("Running AES performance benchmark...")
    benchmark_aes_performance()  # Call the benchmarking function

if __name__ == '__main__':
    server_program()
