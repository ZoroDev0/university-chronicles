#include "Security.h"
#include <QCryptographicHash>
#include <QRandomGenerator>
#include <QStringList>

namespace {
const QString kPrefix = QStringLiteral("sha256$");

QString digest(const QString& salt, const QString& plain) {
    return QString::fromLatin1(
        QCryptographicHash::hash((salt + plain).toUtf8(), QCryptographicHash::Sha256).toHex());
}

// Compare without stopping at the first different character.
bool sameText(const QString& a, const QString& b) {
    if (a.size() != b.size()) return false;
    int diff = 0;
    for (int i = 0; i < a.size(); ++i) diff |= a[i].unicode() ^ b[i].unicode();
    return diff == 0;
}
}

namespace Security {

QString hashPassword(const QString& plain) {
    QByteArray saltBytes(16, Qt::Uninitialized);
    for (char& c : saltBytes) c = static_cast<char>(QRandomGenerator::system()->bounded(256));
    const QString salt = QString::fromLatin1(saltBytes.toHex());
    return kPrefix + salt + "$" + digest(salt, plain);
}

bool isHashed(const QString& stored) {
    return stored.startsWith(kPrefix) && stored.count('$') == 2;
}

bool verifyPassword(const QString& stored, const QString& plain) {
    if (stored.isEmpty()) return false;
    if (!isHashed(stored)) return sameText(stored, plain); // legacy plain text
    const QStringList parts = stored.split('$');
    return sameText(parts[2], digest(parts[1], plain));
}

bool isSafeField(const QString& value) {
    return !value.contains('|') && !value.contains('\n') && !value.contains('\r');
}

}
