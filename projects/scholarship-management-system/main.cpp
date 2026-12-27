#include <QApplication>
#include "ui/LoginWindow.h"
#include "ui/StudentDashboard.h"
#include "ui/AdminDashboard.h"
#include "ui/StudentRegistrationWindow.h"
#include "services/FileManager.h"

int main(int argc, char* argv[]) {
    QApplication app(argc, argv);

    // Pop-up dialogs inherit the white label text of the dark windows,
    // so give them the same dark background to keep them readable.
    app.setStyleSheet(R"(
        QMessageBox, QInputDialog, QDialog { background-color: #1e1e2e; }
        QMessageBox QLabel, QInputDialog QLabel, QDialog QLabel { color: #ffffff; }
        QInputDialog QLineEdit, QDialog QLineEdit, QDialog QSpinBox, QDialog QDoubleSpinBox {
            background-color: #2d2d44; color: #ffffff; border: 1px solid #00a86b; border-radius: 4px; padding: 4px;
        }
        QMessageBox QPushButton, QInputDialog QPushButton {
            background-color: #00a86b; color: #ffffff; border: none; border-radius: 4px; padding: 6px 14px; min-width: 70px;
        }
        QMessageBox QPushButton:hover, QInputDialog QPushButton:hover { background-color: #00c77d; }
        /* Empty area under the row numbers and the table's top-left corner */
        QHeaderView { background-color: #2d2d44; }
        QTableCornerButton::section { background-color: #00a86b; border: none; }
    )");

    // Initialize file manager and data
    FileManager fm("./data");
    fm.ensureDataDirectoryExists();

    // Create main windows
    LoginWindow* loginWindow = new LoginWindow();
    StudentDashboard* studentDashboard = nullptr;
    AdminDashboard* adminDashboard = nullptr;
    StudentRegistrationWindow* registrationWindow = nullptr;

    // Connect login signals for successful student login
    QObject::connect(loginWindow, &LoginWindow::studentLoginSuccessful, [&](const Student& student) {
        loginWindow->hide();
        studentDashboard = new StudentDashboard(student);
        studentDashboard->show();

        QObject::connect(studentDashboard, &StudentDashboard::logoutRequested, [&]() {
            studentDashboard->close();
            studentDashboard->deleteLater(); // safe: we are inside its own signal
            studentDashboard = nullptr;
            loginWindow->resetForm();
            loginWindow->show();
        });
    });

    // Connect registration request signal
    QObject::connect(loginWindow, &LoginWindow::registrationRequested, [&]() {
        if (!registrationWindow) {
            registrationWindow = new StudentRegistrationWindow(loginWindow);
            
            QObject::connect(registrationWindow, &StudentRegistrationWindow::registrationCompleted, [&]() {
                registrationWindow->close();
                registrationWindow->deleteLater();
                registrationWindow = nullptr;
                loginWindow->show();
            });

            QObject::connect(registrationWindow, &StudentRegistrationWindow::registrationCancelled, [&]() {
                registrationWindow->close();
                registrationWindow->deleteLater();
                registrationWindow = nullptr;
                loginWindow->show();
            });
        }
        registrationWindow->show();
    });

    // Connect admin login signal
    QObject::connect(loginWindow, &LoginWindow::adminLoginRequested, [&]() {
        loginWindow->hide();
        adminDashboard = new AdminDashboard();
        adminDashboard->show();

        QObject::connect(adminDashboard, &AdminDashboard::logoutRequested, [&]() {
            adminDashboard->close();
            adminDashboard->deleteLater();
            adminDashboard = nullptr;
            loginWindow->resetForm();
            loginWindow->show();
        });
    });

    loginWindow->show();
    return app.exec();
}

