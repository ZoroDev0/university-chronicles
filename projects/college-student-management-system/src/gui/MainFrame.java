package gui;

import manager.AcademicManager;
import manager.CourseManager;
import manager.ReportGenerator;
import manager.StudentManager;

import javax.swing.*;
import javax.swing.border.EmptyBorder;
import java.awt.*;
import java.awt.event.KeyEvent;

/**
 * Main Application Window for the College Student Management System.
 * Demonstrates:
 * - Top-level Swing Window (JFrame)
 * - Navigation hierarchy using JTabbedPane and JMenuBar
 * - Component coordination and inter-panel communication
 * - Bottom system status bar with live collection metrics
 */
public class MainFrame extends JFrame {

    private final StudentManager studentManager;
    private final CourseManager courseManager;
    private final AcademicManager academicManager;
    private final ReportGenerator reportGenerator;

    // Navigation and Panels
    private JTabbedPane tabbedPane;
    private DashboardPanel dashboardPanel;
    private StudentPanel studentPanel;
    private CoursePanel coursePanel;
    private AcademicPanel academicPanel;
    private SearchPanel searchPanel;
    private SortingPanel sortingPanel;
    private ActivityPanel activityPanel;
    private ReportPanel reportPanel;

    // Status bar label
    private JLabel lblStatus;

    public MainFrame(StudentManager studentManager, CourseManager courseManager,
                     AcademicManager academicManager, ReportGenerator reportGenerator) {
        super("College Student Management System");
        this.studentManager = studentManager;
        this.courseManager = courseManager;
        this.academicManager = academicManager;
        this.reportGenerator = reportGenerator;

        initGUI();
    }

    private void initGUI() {
        setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
        setSize(1180, 760);
        setMinimumSize(new Dimension(980, 640));
        setLocationRelativeTo(null); // Center on screen

        // Build Menu Bar
        setJMenuBar(createAppMenuBar());

        // Main Layout Container
        JPanel contentPane = new JPanel(new BorderLayout());
        setContentPane(contentPane);

        // Tabbed Navigation
        tabbedPane = new JTabbedPane(JTabbedPane.TOP);
        tabbedPane.setFont(new Font("SansSerif", Font.BOLD, 12));

        // Instantiate Panels
        dashboardPanel = new DashboardPanel(studentManager, courseManager, academicManager, this);
        studentPanel = new StudentPanel(studentManager, this);
        coursePanel = new CoursePanel(courseManager, this);
        academicPanel = new AcademicPanel(academicManager, studentManager, courseManager, this);
        searchPanel = new SearchPanel(studentManager);
        sortingPanel = new SortingPanel(studentManager);
        activityPanel = new ActivityPanel(studentManager);
        reportPanel = new ReportPanel(reportGenerator, studentManager);

        // Add tabs matching Prompt #16
        tabbedPane.addTab("Dashboard", dashboardPanel);
        tabbedPane.addTab("Students", studentPanel);
        tabbedPane.addTab("Courses", coursePanel);
        tabbedPane.addTab("Academic Records", academicPanel);
        tabbedPane.addTab("Search", searchPanel);
        tabbedPane.addTab("Sorting", sortingPanel);
        tabbedPane.addTab("Activity History", activityPanel);
        tabbedPane.addTab("Reports", reportPanel);

        // Listener for tab changes to auto-refresh views
        tabbedPane.addChangeListener(e -> {
            int selectedIndex = tabbedPane.getSelectedIndex();
            if (selectedIndex == 0) {
                dashboardPanel.refreshData();
            } else if (selectedIndex == 4) {
                searchPanel.showAllStudents();
            } else if (selectedIndex == 5) {
                sortingPanel.refresh();
            } else if (selectedIndex == 6) {
                activityPanel.loadGlobalHistory();
            } else if (selectedIndex == 7) {
                reportPanel.refreshStudentDropdown();
            }
            updateStatusBar();
        });

        contentPane.add(tabbedPane, BorderLayout.CENTER);

        // Bottom Status Bar
        JPanel statusBar = new JPanel(new BorderLayout());
        statusBar.setBorder(BorderFactory.createCompoundBorder(
                BorderFactory.createMatteBorder(1, 0, 0, 0, new Color(203, 213, 225)),
                new EmptyBorder(6, 12, 6, 12)
        ));
        statusBar.setBackground(new Color(241, 245, 249));

        lblStatus = new JLabel();
        lblStatus.setFont(new Font("SansSerif", Font.PLAIN, 12));
        lblStatus.setForeground(new Color(51, 65, 85));
        updateStatusBar();

        JLabel lblCredit = new JLabel("B.Tech CSE Sem III • Java Mini-Project");
        lblCredit.setFont(new Font("SansSerif", Font.ITALIC, 11));
        lblCredit.setForeground(new Color(100, 116, 139));

        statusBar.add(lblStatus, BorderLayout.WEST);
        statusBar.add(lblCredit, BorderLayout.EAST);
        contentPane.add(statusBar, BorderLayout.SOUTH);
    }

    private JMenuBar createAppMenuBar() {
        JMenuBar menuBar = new JMenuBar();

        // File Menu
        JMenu menuFile = new JMenu("File");
        menuFile.setMnemonic(KeyEvent.VK_F);

        JMenuItem itemDashboard = new JMenuItem("Dashboard");
        itemDashboard.addActionListener(e -> navigateToTab(0));

        JMenuItem itemExit = new JMenuItem("Exit");
        itemExit.setMnemonic(KeyEvent.VK_X);
        itemExit.addActionListener(e -> handleExit());

        menuFile.add(itemDashboard);
        menuFile.addSeparator();
        menuFile.add(itemExit);

        // Modules Menu
        JMenu menuModules = new JMenu("Modules");
        menuModules.setMnemonic(KeyEvent.VK_M);

        String[] modules = {"Students (CRUD)", "Courses", "Academic Records", "Search", "Sorting", "Activity History", "Reports"};
        for (int i = 0; i < modules.length; i++) {
            final int tabIndex = i + 1;
            JMenuItem item = new JMenuItem(modules[i]);
            item.addActionListener(e -> navigateToTab(tabIndex));
            menuModules.add(item);
        }

        // Help Menu
        JMenu menuHelp = new JMenu("Help");
        JMenuItem itemAbout = new JMenuItem("About System & Collections");
        itemAbout.addActionListener(e -> showAboutDialog());
        menuHelp.add(itemAbout);

        menuBar.add(menuFile);
        menuBar.add(menuModules);
        menuBar.add(menuHelp);

        return menuBar;
    }

    public void navigateToTab(int tabIndex) {
        if (tabIndex >= 0 && tabIndex < tabbedPane.getTabCount()) {
            tabbedPane.setSelectedIndex(tabIndex);
        }
    }

    public void notifyDataChanged() {
        dashboardPanel.refreshData();
        studentPanel.refreshTable();
        coursePanel.refreshTable();
        academicPanel.refreshTable();
        searchPanel.showAllStudents();
        sortingPanel.refresh();
        activityPanel.loadGlobalHistory();
        reportPanel.refreshStudentDropdown();
        updateStatusBar();
    }

    private void updateStatusBar() {
        int studentCount = studentManager.getTotalStudentCount();
        int courseCount = courseManager.getTotalCourses();
        int recordCount = academicManager.getTotalRecords();
        lblStatus.setText(String.format("Status: Ready | Students: %d (ArrayList & HashMap) | Courses: %d | Records: %d | Active Map: TreeMap & HashMap",
                studentCount, courseCount, recordCount));
    }

    private void handleExit() {
        int choice = JOptionPane.showConfirmDialog(this,
                "Are you sure you want to exit the application?",
                "Exit Application",
                JOptionPane.YES_NO_OPTION,
                JOptionPane.QUESTION_MESSAGE);
        if (choice == JOptionPane.YES_OPTION) {
            System.exit(0);
        }
    }

    private void showAboutDialog() {
        String msg = "<html><body style='width: 350px; font-family: sans-serif;'>" +
                "<h3 style='color: #1e3a8a;'>College Student Management System</h3>" +
                "<p><b>Course:</b> B.Tech CSE Semester III Java Programming</p>" +
                "<hr/>" +
                "<p><b>Core Collections Used:</b></p>" +
                "<ul>" +
                "<li><b>ArrayList&lt;Student&gt;:</b> Primary resizable array storage</li>" +
                "<li><b>HashMap&lt;String, Student&gt;:</b> Instant <i>O(1)</i> student lookup by ID</li>" +
                "<li><b>TreeMap&lt;String, Student&gt;:</b> Red-Black tree keeping IDs naturally sorted</li>" +
                "<li><b>LinkedList&lt;StudentActivity&gt;:</b> Chronological event/activity audit logging</li>" +
                "<li><b>Comparator&lt;Student&gt;:</b> Multi-criteria dynamic sorting (Name, CGPA, Dept)</li>" +
                "</ul>" +
                "<p><b>Architecture:</b> Layered MVC (Model, Manager, Exception, GUI, Util)</p>" +
                "</body></html>";

        JOptionPane.showMessageDialog(this, msg, "About Application", JOptionPane.INFORMATION_MESSAGE);
    }
}
