
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/ipc.h>
#include <sys/msg.h>
#include <unistd.h>

#define MAX_TEXT 100
#define MAX_PLAYERS 5

struct msg_buffer {
    long msg_type;
    char msg_text[MAX_TEXT];
} message;

int main() {
    key_t key = 1234;  // fixed key
    int msgid = msgget(key, 0666 | IPC_CREAT);
    if (msgid == -1) {
        perror("msgget");
        exit(1);
    }

    printf("🟢 Game Server started. Waiting for player actions...\n");

    while (1) {
        // Receive from any player (ID 1–5)
        msgrcv(msgid, &message, sizeof(message.msg_text), -100, 0);
        int player_id = message.msg_type;
        printf("🎮 Player %d Action: %s\n", player_id, message.msg_text);

        // Create broadcast response
        char response[MAX_TEXT];
        snprintf(response, sizeof(response), "Player %d did: %s", player_id, message.msg_text);

        // Broadcast to all players (1–5)
        for (int i = 1; i <= MAX_PLAYERS; i++) {
            message.msg_type = 100 + i;
            strcpy(message.msg_text, response);
            msgsnd(msgid, &message, sizeof(message.msg_text), 0);
        }

        printf("📢 Broadcasted: %s\n", response);
    }

    return 0;
}
