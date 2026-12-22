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
 * Dedicated Student Search Interface.
 * Demonstrates:
 * - HashMap O(1) direct key lookup demonstration for Student ID
 * - Linear search over ArrayList<Student> for Name and Department
 * - Case-insensitive pattern matching
 * - Educational diagnostics explaining the underlying search algorithm & collection
 */
public class SearchPanel extends JPanel {

    private final StudentManager studentManager;

    private JComboBox<String> cmbSearchCriteria;
    private JTextField txtSearchQuery;
    private JLabel lblAlgorithmDiagnostic;

    private JTable searchTable;
    private DefaultTableModel tableModel;

    public SearchPanel(StudentManager studentManager) {
        this.studentManager = studentManager;

        setLayout(new BorderLayout(10, 10));
        setBorder(new EmptyBorder(10, 10, 10, 10));
        setBackground(new Color(245, 247, 250));

        initComponents();
        showAllStudents();
    }

    private void initComponents() {
        // TOP: Header
        JPanel topPanel = new JPanel(new BorderLayout());
        topPanel.setBackground(new Color(79, 70, 229)); // Indigo
        topPanel.setBorder(new EmptyBorder(10, 15, 10, 15));

        JLabel titleLbl = new JLabel("Search Student Directory (Demonstrating HashMap vs ArrayList Traversal)");
        titleLbl.setFont(new Font("SansSerif", Font.BOLD, 16));
        titleLbl.setForeground(Color.WHITE);
        topPanel.add(titleLbl, BorderLayout.WEST);

        add(topPanel, BorderLayout.NORTH);

        // Controls Area
        JPanel controlsPanel = new JPanel(new BorderLayout(10, 10));
        controlsPanel.setBackground(Color.WHITE);
        controlsPanel.setBorder(BorderFactory.createCompoundBorder(
                BorderFactory.createLineBorder(new Color(203, 213, 225)),
                new EmptyBorder(12, 15, 12, 15)
        ));

        JPanel inputsRow = new JPanel(new FlowLayout(FlowLayout.LEFT, 15, 5));
        inputsRow.setBackground(Color.WHITE);

        inputsRow.add(new JLabel("Search By:"));
        cmbSearchCriteria = new JComboBox<>(new String[]{"Student ID", "Name", "Department"});
        cmbSearchCriteria.setPreferredSize(new Dimension(140, 28));
        inputsRow.add(cmbSearchCriteria);

        inputsRow.add(new JLabel("Enter Keyword:"));
        txtSearchQuery = new JTextField(18);
        txtSearchQuery.setPreferredSize(new Dimension(180, 28));
        txtSearchQuery.addActionListener(e -> executeSearch());
        inputsRow.add(txtSearchQuery);

        JButton btnSearch = new JButton("Search");
        btnSearch.setBackground(new Color(79, 70, 229));
        btnSearch.setForeground(Color.BLACK);
        btnSearch.setFont(new Font("SansSerif", Font.BOLD, 12));
        btnSearch.addActionListener(e -> executeSearch());
        inputsRow.add(btnSearch);

        JButton btnReset = new JButton("Reset / Show All");
        btnReset.addActionListener(e -> {
            txtSearchQuery.setText("");
            showAllStudents();
            lblAlgorithmDiagnostic.setText("Showing all students from ArrayList<Student>.");
        });
        inputsRow.add(btnReset);

        controlsPanel.add(inputsRow, BorderLayout.NORTH);

        // Algorithm Diagnostic label
        lblAlgorithmDiagnostic = new JLabel("Algorithm Diagnostic: Enter a query to execute search.");
        lblAlgorithmDiagnostic.setFont(new Font("SansSerif", Font.ITALIC, 12));
        lblAlgorithmDiagnostic.setForeground(new Color(30, 58, 138));
        controlsPanel.add(lblAlgorithmDiagnostic, BorderLayout.SOUTH);

        add(controlsPanel, BorderLayout.BEFORE_FIRST_LINE);

        // Table in Center
        JPanel tableContainer = new JPanel(new BorderLayout());
        tableContainer.setBackground(Color.WHITE);
        tableContainer.setBorder(BorderFactory.createTitledBorder(
                BorderFactory.createLineBorder(new Color(203, 213, 225)),
                "Search Results",
                TitledBorder.LEFT,
                TitledBorder.TOP,
                new Font("SansSerif", Font.BOLD, 13),
                new Color(79, 70, 229)
        ));

        String[] cols = {"Student ID", "Full Name", "Age", "Department", "Semester", "CGPA", "Email", "Phone"};
        tableModel = new DefaultTableModel(cols, 0) {
            @Override
            public boolean isCellEditable(int row, int col) {
                return false;
            }
        };

        searchTable = new JTable(tableModel);
        searchTable.setRowHeight(24);
        searchTable.getTableHeader().setFont(new Font("SansSerif", Font.BOLD, 12));

        tableContainer.add(new JScrollPane(searchTable), BorderLayout.CENTER);
        add(tableContainer, BorderLayout.CENTER);
    }

    private void executeSearch() {
        String query = txtSearchQuery.getText().trim();
        String criteria = (String) cmbSearchCriteria.getSelectedItem();

        if (query.isEmpty()) {
            showAllStudents();
            lblAlgorithmDiagnostic.setText("Query is empty. Displaying all registered students.");
            return;
        }

        List<Student> results;
        long startTime = System.nanoTime();

        if ("Student ID".equals(criteria)) {
            // Demonstrates HashMap lookup
            results = studentManager.searchById(query);
            long elapsed = System.nanoTime() - startTime;
            if (studentManager.exists(query)) {
                lblAlgorithmDiagnostic.setText(String.format(
                        "Direct HashMap O(1) key lookup on ID '%s' found in %.3f ms.",
                        query.toUpperCase(), elapsed / 1_000_000.0));
            } else {
                lblAlgorithmDiagnostic.setText(String.format(
                        "HashMap O(1) lookup + ArrayList fallback search for '%s' returned %d match(es) in %.3f ms.",
                        query, results.size(), elapsed / 1_000_000.0));
            }
        } else if ("Name".equals(criteria)) {
            // Demonstrates linear scan over ArrayList
            results = studentManager.searchByName(query);
            long elapsed = System.nanoTime() - startTime;
            lblAlgorithmDiagnostic.setText(String.format(
                    "Linear case-insensitive scan over ArrayList<Student> for name containing '%s' returned %d match(es) in %.3f ms.",
                    query, results.size(), elapsed / 1_000_000.0));
        } else {
            // Demonstrates department scan over ArrayList
            results = studentManager.searchByDepartment(query);
            long elapsed = System.nanoTime() - startTime;
            lblAlgorithmDiagnostic.setText(String.format(
                    "Linear case-insensitive scan over ArrayList<Student> for department containing '%s' returned %d match(es) in %.3f ms.",
                    query, results.size(), elapsed / 1_000_000.0));
        }

        populateTable(results);
    }

    public void showAllStudents() {
        List<Student> all = studentManager.getAllStudents();
        populateTable(all);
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
