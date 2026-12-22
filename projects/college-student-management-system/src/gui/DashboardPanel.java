package gui;

import manager.AcademicManager;
import manager.CourseManager;
import manager.StudentManager;
import model.StudentActivity;

import javax.swing.*;
import javax.swing.border.EmptyBorder;
import javax.swing.border.LineBorder;
import javax.swing.border.TitledBorder;
import javax.swing.table.DefaultTableModel;
import java.awt.*;
import java.util.List;

/**
 * Overview Dashboard Panel presenting key metrics, collections architecture, and recent events.
 * Demonstrates: Swing layout hierarchy (BorderLayout, GridLayout, FlowLayout).
 */
public class DashboardPanel extends JPanel {

    private final StudentManager studentManager;
    private final CourseManager courseManager;
    private final AcademicManager academicManager;
    private final MainFrame mainFrame;

    private JLabel lblTotalStudents;
    private JLabel lblTotalCourses;
    private JLabel lblTotalRecords;
    private JLabel lblAvgCGPA;
    private DefaultTableModel activityTableModel;

    public DashboardPanel(StudentManager studentManager, CourseManager courseManager,
                          AcademicManager academicManager, MainFrame mainFrame) {
        this.studentManager = studentManager;
        this.courseManager = courseManager;
        this.academicManager = academicManager;
        this.mainFrame = mainFrame;

        setLayout(new BorderLayout(15, 15));
        setBorder(new EmptyBorder(15, 15, 15, 15));
        setBackground(new Color(245, 247, 250));

        initComponents();
        refreshData();
    }

    private void initComponents() {
        // TOP: Header banner + KPI Metric Cards
        JPanel topContainer = new JPanel(new BorderLayout(10, 10));
        topContainer.setOpaque(false);

        // Header
        JPanel headerPanel = new JPanel(new BorderLayout());
        headerPanel.setBackground(new Color(30, 58, 138)); // Deep Navy Blue
        headerPanel.setBorder(new EmptyBorder(15, 20, 15, 20));

        JLabel titleLabel = new JLabel("College Student Management System — Administrator Dashboard");
        titleLabel.setFont(new Font("SansSerif", Font.BOLD, 18));
        titleLabel.setForeground(Color.WHITE);

        JLabel subLabel = new JLabel("B.Tech CSE Semester III Java Mini-Project | Core Java • Collections Framework • Swing GUI");
        subLabel.setFont(new Font("SansSerif", Font.PLAIN, 12));
        subLabel.setForeground(new Color(219, 234, 254));

        headerPanel.add(titleLabel, BorderLayout.NORTH);
        headerPanel.add(subLabel, BorderLayout.SOUTH);
        topContainer.add(headerPanel, BorderLayout.NORTH);

        // KPI Cards Row
        JPanel cardsGrid = new JPanel(new GridLayout(1, 4, 15, 10));
        cardsGrid.setOpaque(false);

        lblTotalStudents = new JLabel("0", SwingConstants.CENTER);
        lblTotalCourses = new JLabel("0", SwingConstants.CENTER);
        lblTotalRecords = new JLabel("0", SwingConstants.CENTER);
        lblAvgCGPA = new JLabel("0.00", SwingConstants.CENTER);

        cardsGrid.add(createCard("Total Students", lblTotalStudents, "Stored in ArrayList & HashMap", new Color(37, 99, 235)));
        cardsGrid.add(createCard("Total Courses", lblTotalCourses, "Offered across departments", new Color(13, 148, 136)));
        cardsGrid.add(createCard("Academic Records", lblTotalRecords, "Grades & credits tracked", new Color(217, 119, 6)));
        cardsGrid.add(createCard("Average CGPA", lblAvgCGPA, "Scale 0.0 - 10.0", new Color(124, 58, 237)));

        topContainer.add(cardsGrid, BorderLayout.CENTER);
        add(topContainer, BorderLayout.NORTH);

        // CENTER: 2 Columns (Left: Java Collections Architecture, Right: Recent Activity Log)
        JPanel centerPanel = new JPanel(new GridLayout(1, 2, 15, 15));
        centerPanel.setOpaque(false);

        // Left: Collections Architecture Explanatory Panel
        centerPanel.add(createCollectionsExplodedPanel());

        // Right: Recent Activity from LinkedList<StudentActivity>
        centerPanel.add(createRecentActivityPanel());

        add(centerPanel, BorderLayout.CENTER);

        // BOTTOM: Quick Navigation Actions
        JPanel quickNavPanel = new JPanel(new FlowLayout(FlowLayout.RIGHT, 10, 5));
        quickNavPanel.setOpaque(false);

        JButton btnManageStudents = new JButton("Manage Students →");
        btnManageStudents.addActionListener(e -> mainFrame.navigateToTab(1));

        JButton btnManageCourses = new JButton("Manage Courses →");
        btnManageCourses.addActionListener(e -> mainFrame.navigateToTab(2));

        JButton btnSearch = new JButton("Search Records →");
        btnSearch.addActionListener(e -> mainFrame.navigateToTab(4));

        JButton btnReports = new JButton("Generate Reports →");
        btnReports.addActionListener(e -> mainFrame.navigateToTab(7));

        quickNavPanel.add(new JLabel("Quick Navigation: "));
        quickNavPanel.add(btnManageStudents);
        quickNavPanel.add(btnManageCourses);
        quickNavPanel.add(btnSearch);
        quickNavPanel.add(btnReports);

        add(quickNavPanel, BorderLayout.SOUTH);
    }

    private JPanel createCard(String title, JLabel valueLabel, String subtext, Color accent) {
        JPanel card = new JPanel(new BorderLayout(5, 5));
        card.setBackground(Color.WHITE);
        card.setBorder(BorderFactory.createCompoundBorder(
                new LineBorder(new Color(226, 232, 240), 1, true),
                new EmptyBorder(12, 15, 12, 15)
        ));

        JLabel titleLbl = new JLabel(title);
        titleLbl.setFont(new Font("SansSerif", Font.BOLD, 12));
        titleLbl.setForeground(new Color(100, 116, 139));

        valueLabel.setFont(new Font("SansSerif", Font.BOLD, 26));
        valueLabel.setForeground(accent);

        JLabel subLbl = new JLabel(subtext);
        subLbl.setFont(new Font("SansSerif", Font.ITALIC, 11));
        subLbl.setForeground(new Color(148, 163, 184));
        subLbl.setHorizontalAlignment(SwingConstants.CENTER);

        card.add(titleLbl, BorderLayout.NORTH);
        card.add(valueLabel, BorderLayout.CENTER);
        card.add(subLbl, BorderLayout.SOUTH);

        return card;
    }

    private JPanel createCollectionsExplodedPanel() {
        JPanel panel = new JPanel(new BorderLayout(10, 10));
        panel.setBackground(Color.WHITE);
        panel.setBorder(BorderFactory.createCompoundBorder(
                new LineBorder(new Color(226, 232, 240), 1, true),
                new EmptyBorder(12, 12, 12, 12)
        ));

        JLabel heading = new JLabel("Active Java Collections Framework in Project");
        heading.setFont(new Font("SansSerif", Font.BOLD, 14));
        heading.setForeground(new Color(30, 41, 59));
        panel.add(heading, BorderLayout.NORTH);

        JEditorPane infoPane = new JEditorPane();
        infoPane.setEditable(false);
        infoPane.setContentType("text/html");
        infoPane.setText("<html><body style='font-family:sans-serif; font-size:11px; color:#334155; margin:5px;'>" +
                "<p><b>1. ArrayList&lt;Student&gt;</b> — Primary collection storing all students dynamically with indexed <i>O(1)</i> access.</p>" +
                "<p><b>2. HashMap&lt;String, Student&gt;</b> — Hash table indexing <code>Student ID &rarr; Student</code> for lightning-fast <i>O(1)</i> average search and duplicate validation.</p>" +
                "<p><b>3. TreeMap&lt;String, Student&gt;</b> — Red-Black tree maintaining students strictly in natural sorted order by Student ID with guaranteed <i>O(log N)</i> complexity.</p>" +
                "<p><b>4. LinkedList&lt;StudentActivity&gt;</b> — Doubly-linked list for storing real-time audit logs and history with <i>O(1)</i> head/tail insertion.</p>" +
                "<p><b>5. Comparator&lt;Student&gt;</b> — Implemented for dynamic multi-criteria sorting (Name, CGPA descending, Department).</p>" +
                "</body></html>");
        infoPane.setCaretPosition(0);

        JScrollPane scroll = new JScrollPane(infoPane);
        scroll.setBorder(null);
        panel.add(scroll, BorderLayout.CENTER);

        return panel;
    }

    private JPanel createRecentActivityPanel() {
        JPanel panel = new JPanel(new BorderLayout(5, 5));
        panel.setBackground(Color.WHITE);
        panel.setBorder(BorderFactory.createCompoundBorder(
                new LineBorder(new Color(226, 232, 240), 1, true),
                new EmptyBorder(12, 12, 12, 12)
        ));

        JLabel heading = new JLabel("Recent System Activity (LinkedList<StudentActivity>)");
        heading.setFont(new Font("SansSerif", Font.BOLD, 14));
        heading.setForeground(new Color(30, 41, 59));
        panel.add(heading, BorderLayout.NORTH);

        String[] cols = {"Timestamp", "Action", "Details"};
        activityTableModel = new DefaultTableModel(cols, 0) {
            @Override
            public boolean isCellEditable(int row, int col) {
                return false;
            }
        };

        JTable table = new JTable(activityTableModel);
        table.setRowHeight(22);
        table.getTableHeader().setFont(new Font("SansSerif", Font.BOLD, 11));
        table.setFont(new Font("SansSerif", Font.PLAIN, 11));
        table.getColumnModel().getColumn(0).setPreferredWidth(130);
        table.getColumnModel().getColumn(1).setPreferredWidth(140);
        table.getColumnModel().getColumn(2).setPreferredWidth(230);

        JScrollPane scroll = new JScrollPane(table);
        panel.add(scroll, BorderLayout.CENTER);

        return panel;
    }

    public void refreshData() {
        lblTotalStudents.setText(String.valueOf(studentManager.getTotalStudentCount()));
        lblTotalCourses.setText(String.valueOf(courseManager.getTotalCourses()));
        lblTotalRecords.setText(String.valueOf(academicManager.getTotalRecords()));
        lblAvgCGPA.setText(String.format("%.2f", studentManager.calculateOverallAverageCGPA()));

        // Populate recent activity from LinkedList
        activityTableModel.setRowCount(0);
        List<StudentActivity> activities = studentManager.getGlobalActivityLog();
        int count = 0;
        for (StudentActivity act : activities) {
            activityTableModel.addRow(new Object[]{act.getDateTime(), act.getActivityType(), act.getDescription()});
            count++;
            if (count >= 15) break; // show recent 15
        }
    }
}
