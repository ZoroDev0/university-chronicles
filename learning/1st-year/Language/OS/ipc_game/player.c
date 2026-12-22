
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

int main(int argc, char *argv[]) {
    if (argc < 2) {
        printf("Usage: %s <player_id>\n", argv[0]);
        exit(1);
    }

    int player_id = atoi(argv[1]);
    if (player_id < 1 || player_id > MAX_PLAYERS) {
        printf("❌ Only %d players allowed (IDs 1–%d).\n", MAX_PLAYERS, MAX_PLAYERS);
        exit(1);
    }

    key_t key = 1234;  // fixed key
    int msgid = msgget(key, 0666);
    if (msgid == -1) {
        perror("msgget");
        exit(1);
    }

    printf("🟡 Player %d joined the game.\n", player_id);

    while (1) {
        char action[MAX_TEXT];
        printf("Player %d - Enter action (move/attack/pickup): ", player_id);
        fgets(action, MAX_TEXT, stdin);
        action[strcspn(action, "\n")] = 0;

        // Send action with player's ID
        message.msg_type = player_id;
        strcpy(message.msg_text, action);
        msgsnd(msgid, &message, sizeof(message.msg_text), 0);

        // Receive update (broadcast from server)
        msgrcv(msgid, &message, sizeof(message.msg_text), 100 + player_id, 0);
        printf("📥 Player %d Update: %s\n", player_id, message.msg_text);
    }

    return 0;
}
