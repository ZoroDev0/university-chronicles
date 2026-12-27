#ifndef SECURITY_H
#define SECURITY_H

#include <QString>

// Password storage helpers.
// Passwords are kept as "sha256$<salt>$<hash>" instead of plain text.
// Old plain-text entries (like the sample data) still work and are upgraded
// to the hashed form the next time that person logs in.
namespace Security {
    QString hashPassword(const QString& plain);
    bool verifyPassword(const QString& stored, const QString& plain);
    bool isHashed(const QString& stored);

    // Text saved in the '|' separated data files must not contain the
    // separator or line breaks, or it would corrupt the file.
    bool isSafeField(const QString& value);
}

#endif // SECURITY_H
