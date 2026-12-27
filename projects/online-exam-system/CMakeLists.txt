cmake_minimum_required(VERSION 3.16)
project(OnlineExamSystem LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

find_package(CURL REQUIRED)
find_package(Threads REQUIRED)

# Code shared by the console and GUI versions
set(CORE_SOURCES
    src/APIQuestionGenerator.cpp
    src/EnvLoader.cpp
    src/Question.cpp
    src/QuestionBank.cpp
    src/ResultAnalyzer.cpp
    src/Student.cpp
    src/TimerManager.cpp
)

# Console version
add_executable(OnlineExamSystem main.cpp src/ConsoleUI.cpp ${CORE_SOURCES})
target_include_directories(OnlineExamSystem PRIVATE include)
target_link_libraries(OnlineExamSystem PRIVATE CURL::libcurl Threads::Threads)

# GUI version (Qt 6, or Qt 5 as a fallback)
find_package(QT NAMES Qt6 Qt5 COMPONENTS Widgets QUIET)
if(QT_FOUND)
    find_package(Qt${QT_VERSION_MAJOR} REQUIRED COMPONENTS Widgets)
    set(CMAKE_AUTOMOC ON)
    add_executable(OnlineExamGUI
        gui/guimain.cpp
        gui/MainWindow.cpp   gui/MainWindow.h
        gui/SetupWidget.cpp  gui/SetupWidget.h
        gui/ExamWidget.cpp   gui/ExamWidget.h
        gui/ResultWidget.cpp gui/ResultWidget.h
        ${CORE_SOURCES}
    )
    target_include_directories(OnlineExamGUI PRIVATE include gui)
    target_link_libraries(OnlineExamGUI PRIVATE Qt${QT_VERSION_MAJOR}::Widgets CURL::libcurl Threads::Threads)
else()
    message(STATUS "Qt not found: only the console version (OnlineExamSystem) will be built")
endif()

# Helper that writes data/questions.txt
add_executable(generate_questions tools/generate_questions.cpp)
