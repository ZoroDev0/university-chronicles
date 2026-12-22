package gui;

import manager.StudentManager;
import model.Student;

import javax.swing.*;
import javax.swing.border.EmptyBorder;
import javax.swing.border.TitledBorder;
import javax.swing.table.DefaultTableModel;
import java.awt.*;
import java.util.List;

/**
 * Dedicated Student Sorting Interface.
 * Demonstrates:
 * - Java Comparator interface & lambda expressions
 * - Comparator.comparing(), Comparator.reversed()
 * - TreeMap<String, Student> natural sorted order retrieval (Red-Black Tree)
 * - Dynamic UI table updates
 */
public class SortingPanel extends JPanel {

    private final StudentManager studentManager;

    private JComboBox<String> cmbSortField;
    private JRadioButton rbAscending;
    private JRadioButton rbDescending;
    private JLabel lblComparatorInfo;

    private JTable sortTable;
    private DefaultTableModel tableModel;

    public SortingPanel(StudentManager studentManager) {
        this.studentManager = studentManager;

        setLayout(new BorderLayout(10, 10));
        setBorder(new EmptyBorder(10, 10, 10, 10));
        setBackground(new Color(245, 247, 250));

        initComponents();
        applySorting();
    }

    private void initComponents() {
        // TOP: Header
        JPanel topPanel = new JPanel(new BorderLayout());
        topPanel.setBackground(new Color(124, 58, 237)); // Purple
        topPanel.setBorder(new EmptyBorder(10, 15, 10, 15));

        JLabel titleLbl = new JLabel("Sorting Engine (Demonstrating TreeMap vs Java Comparator)");
        titleLbl.setFont(new Font("SansSerif", Font.BOLD, 16));
        titleLbl.setForeground(Color.WHITE);
        topPanel.add(titleLbl, BorderLayout.WEST);

        add(topPanel, BorderLayout.NORTH);

        // Sorting Controls Card
        JPanel controlsCard = new JPanel(new BorderLayout(10, 10));
        controlsCard.setBackground(Color.WHITE);
        controlsCard.setBorder(BorderFactory.createCompoundBorder(
                BorderFactory.createLineBorder(new Color(203, 213, 225)),
                new EmptyBorder(12, 15, 12, 15)
        ));

        JPanel controlsRow = new JPanel(new FlowLayout(FlowLayout.LEFT, 15, 5));
        controlsRow.setBackground(Color.WHITE);

        controlsRow.add(new JLabel("Sort By:"));
        cmbSortField = new JComboBox<>(new String[]{"Student ID", "Name", "CGPA", "Department"});
        cmbSortField.setPreferredSize(new Dimension(140, 28));
        cmbSortField.addActionListener(e -> {
            // When CGPA is selected, default to Descending
            if ("CGPA".equals(cmbSortField.getSelectedItem())) {
                rbDescending.setSelected(true);
            }
            applySorting();
        });
        controlsRow.add(cmbSortField);

        controlsRow.add(new JLabel("Order:"));
        rbAscending = new JRadioButton("Ascending", true);
        rbDescending = new JRadioButton("Descending", false);
        ButtonGroup group = new ButtonGroup();
        group.add(rbAscending);
        group.add(rbDescending);
        rbAscending.setBackground(Color.WHITE);
        rbDescending.setBackground(Color.WHITE);

        rbAscending.addActionListener(e -> applySorting());
        rbDescending.addActionListener(e -> applySorting());

        controlsRow.add(rbAscending);
        controlsRow.add(rbDescending);

        JButton btnApply = new JButton("Sort Now");
        btnApply.setBackground(new Color(124, 58, 237));
        btnApply.setForeground(Color.BLACK);
        btnApply.setFont(new Font("SansSerif", Font.BOLD, 12));
        btnApply.addActionListener(e -> applySorting());
        controlsRow.add(btnApply);

        // Button demonstrating TreeMap
        JButton btnTreeMap = new JButton("Fetch via TreeMap (Auto Sorted)");
        btnTreeMap.setBackground(new Color(30, 58, 138));
        btnTreeMap.setForeground(Color.BLACK);
        btnTreeMap.setFont(new Font("SansSerif", Font.BOLD, 11));
        btnTreeMap.setToolTipText("Fetches students directly from TreeMap<String, Student> where keys are kept in Red-Black sorted order.");
        btnTreeMap.addActionListener(e -> handleTreeMapSort());
        controlsRow.add(btnTreeMap);

        controlsCard.add(controlsRow, BorderLayout.NORTH);

        // Comparator / Mechanism Diagnostic Label
        lblComparatorInfo = new JLabel("Mechanism: Active Sorting details will appear here.");
        lblComparatorInfo.setFont(new Font("SansSerif", Font.BOLD, 12));
        lblComparatorInfo.setForeground(new Color(88, 28, 135));
        controlsCard.add(lblComparatorInfo, BorderLayout.SOUTH);

        add(controlsCard, BorderLayout.BEFORE_FIRST_LINE);

        // Table
        JPanel tableContainer = new JPanel(new BorderLayout());
        tableContainer.setBackground(Color.WHITE);
        tableContainer.setBorder(BorderFactory.createTitledBorder(
                BorderFactory.createLineBorder(new Color(203, 213, 225)),
                "Sorted Student Records",
                TitledBorder.LEFT,
                TitledBorder.TOP,
                new Font("SansSerif", Font.BOLD, 13),
                new Color(124, 58, 237)
        ));

        String[] cols = {"Student ID", "Full Name", "Age", "Department", "Semester", "CGPA", "Email", "Phone"};
        tableModel = new DefaultTableModel(cols, 0) {
            @Override
            public boolean isCellEditable(int row, int col) {
                return false;
            }
        };

        sortTable = new JTable(tableModel);
        sortTable.setRowHeight(24);
        sortTable.getTableHeader().setFont(new Font("SansSerif", Font.BOLD, 12));

        tableContainer.add(new JScrollPane(sortTable), BorderLayout.CENTER);
        add(tableContainer, BorderLayout.CENTER);
    }

    private void applySorting() {
        String criteria = (String) cmbSortField.getSelectedItem();
        boolean ascending = rbAscending.isSelected();

        String codeKey = "ID";
        if ("Name".equals(criteria)) codeKey = "NAME";
        else if ("CGPA".equals(criteria)) codeKey = "CGPA";
        else if ("Department".equals(criteria)) codeKey = "DEPARTMENT";

        List<Student> sorted = studentManager.getSortedStudents(codeKey, ascending);

        String explanation;
        switch (codeKey) {
            case "NAME":
                explanation = "Comparator: Comparator.comparing(Student::getName, CASE_INSENSITIVE_ORDER)" +
                        (ascending ? "" : ".reversed()") + " executed across ArrayList.";
                break;
            case "CGPA":
                explanation = "Comparator: Comparator.comparingDouble(Student::getCgpa)" +
                        (ascending ? "" : ".reversed()") + " [Highest to lowest ranking].";
                break;
            case "DEPARTMENT":
                explanation = "Comparator: Comparator.comparing(Student::getDepartment, CASE_INSENSITIVE_ORDER)" +
                        (ascending ? "" : ".reversed()") + " [Alphabetical by Department].";
                break;
            default:
                explanation = "Comparator: Comparator.comparing(Student::getStudentId)" +
                        (ascending ? "" : ".reversed()") + " [Alphanumeric ID order].";
                break;
        }

        lblComparatorInfo.setText("Active Implementation: " + explanation);
        populateTable(sorted);
    }

    private void handleTreeMapSort() {
        List<Student> treeMapValues = studentManager.getStudentsSortedByIdTreeMap();
        lblComparatorInfo.setText("Active Implementation: Retrieved directly from TreeMap<String, Student>.values() — Maintained in Red-Black tree O(log N) natural order.");
        cmbSortField.setSelectedItem("Student ID");
        rbAscending.setSelected(true);
        populateTable(treeMapValues);
    }

    public void refresh() {
        applySorting();
    }

    private void populateTable(List<Student> students) {
        tableModel.setRowCount(0);
        for (Student s : students) {
            tableModel.addRow(new Object[]{
                    s.getStudentId(),
                    s.getName(),
                    s.getAge(),
                    s.getDepartment(),
                    s.getSemester(),
                    String.format("%.2f", s.getCgpa()),
                    s.getEmail(),
                    s.getPhone()
            });
        }
    }
}
