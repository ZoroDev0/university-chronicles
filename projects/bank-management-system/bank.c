#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <ctype.h>
#include <openssl/sha.h>

#ifdef _WIN32
#include <conio.h>      // _getch: read a key without showing it
static int readKey(void) { return _getch(); }
#else
#include <termios.h>
#include <unistd.h>
// Read one key without echoing it (Linux / macOS)
static int readKey(void) {
    struct termios oldt, newt;
    tcgetattr(STDIN_FILENO, &oldt);
    newt = oldt;
    newt.c_lflag &= ~(ICANON | ECHO);
    tcsetattr(STDIN_FILENO, TCSANOW, &newt);
    int c = getchar();
    tcsetattr(STDIN_FILENO, TCSANOW, &oldt);
    return c;
}
#endif

#define MAX_ACCOUNTS 100
#define MAX_NAME_LEN 50
#define PIN_LEN 4
#define HASH_LEN 65  

typedef enum { SAVINGS, CURRENT } AccountType;

typedef struct {
    char name[MAX_NAME_LEN];
    int accountNumber;
    char hashedPIN[HASH_LEN];
    float balance;
    AccountType accountType;
    time_t lastInterestApplied;
} Account;

Account accounts[MAX_ACCOUNTS];
int accountCount = 0;

// Read a whole line and turn it into a number. Typing letters used to
// leave the menu stuck in an endless loop; now the user is asked again.
int readInt(const char *prompt) {
    char line[64];
    for (;;) {
        printf("%s", prompt);
        fflush(stdout);
        if (!fgets(line, sizeof line, stdin)) exit(0);   // input closed
        char *end;
        long v = strtol(line, &end, 10);
        while (*end == ' ' || *end == '\t' || *end == '\r') end++;
        if (end != line && (*end == '\n' || *end == '\0')) return (int)v;
        printf("Please enter a whole number.\n");
    }
}

float readAmount(const char *prompt) {
    char line[64];
    for (;;) {
        printf("%s", prompt);
        fflush(stdout);
        if (!fgets(line, sizeof line, stdin)) exit(0);
        char *end;
        float v = strtof(line, &end);
        while (*end == ' ' || *end == '\t' || *end == '\r') end++;
        if (end != line && (*end == '\n' || *end == '\0')) return v;
        printf("Please enter an amount, for example 2500 or 99.50\n");
    }
}

// Read a 4-digit PIN without showing it. Only digits count; Backspace works.
void getMaskedPIN(char *pin) {
    printf("\nEnter your 4-digit PIN: ");
    fflush(stdout);

    int i = 0;
    while (i < PIN_LEN) {
        int c = readKey();
        if (c == EOF) exit(0);
        if ((c == '\b' || c == 127) && i > 0) {   // Backspace / Delete
            i--;
            printf("\b \b");
        } else if (isdigit(c)) {
            pin[i++] = (char)c;
            printf("*");
        }
        fflush(stdout);
    }
    pin[PIN_LEN] = '\0';
    printf("\n");
}

// Hashing function for PIN security
void hashPIN(const char *pin, char *hashedPIN) {
    unsigned char hash[SHA256_DIGEST_LENGTH];
    SHA256((unsigned char*)pin, strlen(pin), hash);
    for (int i = 0; i < SHA256_DIGEST_LENGTH; i++) {
        sprintf(hashedPIN + (i * 2), "%02x", hash[i]);
    }
    hashedPIN[64] = '\0';  
}

// Authenticate user with hashed PIN
int authenticateUser(int accountIndex) {
    char pin[PIN_LEN + 1], hashedInput[HASH_LEN];

    getMaskedPIN(pin);

    // Hash input PIN and compare with stored hash
    hashPIN(pin, hashedInput);
    if (strcmp(hashedInput, accounts[accountIndex].hashedPIN) == 0) {
        return 1;
    } else {
        printf("\nIncorrect PIN. Access Denied!\n");
        return 0;
    }
}

// Find an account by account number
int findAccount(int accountNumber) {
    for (int i = 0; i < accountCount; i++) {
        if (accounts[i].accountNumber == accountNumber) {
            return i;
        }
    }
    return -1;
}

// Save accounts to file
void saveAccountsToFile() {
    FILE *file = fopen("accounts.dat", "wb");
    if (!file) {
        printf("\nError saving accounts!\n");
        return;
    }
    fwrite(&accountCount, sizeof(int), 1, file);
    fwrite(accounts, sizeof(Account), accountCount, file);
    fclose(file);
}

// Load accounts from file
void loadAccountsFromFile() {
    FILE *file = fopen("accounts.dat", "rb");
    if (!file) return;  
    int count = 0;
    // Never trust the count stored in the file: a damaged file must not
    // write past the end of the accounts array.
    if (fread(&count, sizeof(int), 1, file) != 1 || count < 0 || count > MAX_ACCOUNTS) {
        printf("\nWarning: accounts.dat looks damaged, starting with no accounts.\n");
        fclose(file);
        return;
    }
    accountCount = (int)fread(accounts, sizeof(Account), count, file);
    fclose(file);
}

// Function to check if the name is already in use
int isNameTaken(const char *name) {
    for (int i = 0; i < accountCount; i++) {
        if (strcmp(accounts[i].name, name) == 0) {
            return 1; // Name already exists
        }
    }
    return 0; // Name is unique
}

// Create a new bank account with a unique name
void createAccount() {
    if (accountCount >= MAX_ACCOUNTS) {
        printf("\nMaximum account limit reached.\n");
        return;
    }

    Account newAccount;

    // Check for unique name
    do {
        printf("\nEnter Your Name: ");
        if (!fgets(newAccount.name, MAX_NAME_LEN, stdin)) exit(0);
        if (!strchr(newAccount.name, '\n')) {        // name too long: drop the rest of the line
            int c;
            while ((c = getchar()) != '\n' && c != EOF) {}
        }
        newAccount.name[strcspn(newAccount.name, "\r\n")] = '\0'; // Remove newline character

        if (newAccount.name[0] == '\0') {
            printf("\nName cannot be empty.\n");
        } else if (isNameTaken(newAccount.name)) {
            printf("\nThis name is already registered! Please use a different name.\n");
        }
    } while (newAccount.name[0] == '\0' || isNameTaken(newAccount.name));

    // Ensure unique account number
    do {
        newAccount.accountNumber = readInt("\nEnter a Unique Account Number: ");
        if (newAccount.accountNumber <= 0) {
            printf("\nInvalid Account Number! Must be positive.\n");
        }
        if (findAccount(newAccount.accountNumber) != -1) {
            printf("\nAccount number already exists. Choose another.\n");
        }
    } while (newAccount.accountNumber <= 0 || findAccount(newAccount.accountNumber) != -1);

    // Securely input and hash the PIN (asked twice so a typo cannot lock you out)
    char pin[PIN_LEN + 1], again[PIN_LEN + 1];
    for (;;) {
        getMaskedPIN(pin);
        printf("Confirm PIN.");
        getMaskedPIN(again);
        if (strcmp(pin, again) == 0) break;
        printf("\nThe two PINs did not match. Try again.\n");
    }

    hashPIN(pin, newAccount.hashedPIN);

    int type;
    do {
        type = readInt("\nSelect Account Type (0 = SAVINGS, 1 = CURRENT): ");
    } while (type != SAVINGS && type != CURRENT);
    newAccount.accountType = (AccountType)type;

    newAccount.balance = 0;
    newAccount.lastInterestApplied = time(NULL);

    // Store the new account
    accounts[accountCount++] = newAccount;
    saveAccountsToFile();

    printf("\nAccount Created Successfully!\n");
}


// Deposit money into an account
void depositAmount() {
    int accountNumber, index;
    float amount;
    accountNumber = readInt("\nEnter Account Number: ");
    index = findAccount(accountNumber);
    if (index == -1) {
        printf("\nAccount Not Found!\n");
        return;
    }
    amount = readAmount("\nEnter Amount to Deposit: ");
    if (amount <= 0) {
        printf("\nInvalid Amount!\n");
        return;
    }
    accounts[index].balance += amount;
    saveAccountsToFile();
    printf("\nDeposit Successful! New Balance: Rs %.2f\n", accounts[index].balance);
}

// Withdraw money from an account
void withdrawAmount() {
    int accountNumber, index;
    float amount;
    accountNumber = readInt("\nEnter Account Number: ");
    index = findAccount(accountNumber);
    if (index == -1) {
        printf("\nAccount Not Found!\n");
        return;
    }
    if (!authenticateUser(index)) {
        return;
    }
    amount = readAmount("\nEnter Amount to Withdraw: ");
    if (amount <= 0 || amount > accounts[index].balance) {
        printf("\nInvalid or Insufficient Funds!\n");
        return;
    }
    accounts[index].balance -= amount;
    saveAccountsToFile();
    printf("\nWithdrawal Successful! New Balance: Rs %.2f\n", accounts[index].balance);
}

// Balance enquiry for an account
void balanceEnquiry() {
    int accountNumber, index;
    accountNumber = readInt("\nEnter Account Number: ");
    index = findAccount(accountNumber);
    if (index == -1) {
        printf("\nAccount Not Found!\n");
        return;
    }
    if (!authenticateUser(index)) {
        return;
    }
    printf("\nAccount Balance: Rs %.2f\n", accounts[index].balance);
}

// Delete an account
void deleteAccount() {
    int accountNumber, index;
    accountNumber = readInt("\nEnter Account Number to Delete: ");
    index = findAccount(accountNumber);
    if (index == -1) {
        printf("\nAccount Not Found!\n");
        return;
    }
    if (!authenticateUser(index)) {
        return;
    }

    for (int i = index; i < accountCount - 1; i++) {
        accounts[i] = accounts[i + 1];
    }
    accountCount--;
    saveAccountsToFile();
    printf("\nYour account has been successfully closed. We appreciate your trust and hope to serve you again in the future!\n");
}

// Display menu and handle user input
void menu() {
    int choice;
    do {
        printf("\n===== Bank Management System =====\n");
        printf("1. Create Account\n");
        printf("2. Deposit Money\n");
        printf("3. Withdraw Money\n");
        printf("4. Balance Enquiry\n");
        printf("5. Delete Account\n");
        printf("6. Exit\n");
        choice = readInt("Enter Your Choice: ");

        switch (choice) {
            case 1: createAccount(); break;
            case 2: depositAmount(); break;
            case 3: withdrawAmount(); break;
            case 4: balanceEnquiry(); break;
            case 5: deleteAccount(); break;
            case 6: printf("\nThank you for using our bank system!\n"); break;
            default: printf("\nInvalid Choice! Try again.\n");
        }
    } while (choice != 6);
}

// Main function
int main() {
    loadAccountsFromFile();
    menu();
    return 0;
}
