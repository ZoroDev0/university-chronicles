package gui;

import exception.StudentNotFoundException;
import manager.StudentManager;
import model.Student;
import model.StudentActivity;

import javax.swing.*;
import javax.swing.border.EmptyBorder;
import javax.swing.border.TitledBorder;
import javax.swing.table.DefaultTableModel;
import java.awt.*;
import java.util.List;

/**
 * Activity History & Audit Trail Interface.
 * Demonstrates:
 * - LinkedList<StudentActivity> usage for chronological event logging
 * - O(1) head/tail insertions without array re-allocation
 * - Global vs Student-specific history views
 */
public class ActivityPanel extends JPanel {

    private final StudentManager studentManager;

    private JComboBox<String> cmbViewMode;
    private JTextField txtStudentId;
    private JTable activityTable;
    private DefaultTableModel tableModel;

    public ActivityPanel(StudentManager studentManager) {
        this.studentManager = studentManager;

        setLayout(new BorderLayout(10, 10));
        setBorder(new EmptyBorder(10, 10, 10, 10));
        setBackground(new Color(245, 247, 250));

        initComponents();
        loadGlobalHistory();
    }

    private void initComponents() {
        // TOP: Header
        JPanel topPanel = new JPanel(new BorderLayout());
        topPanel.setBackground(new Color(15, 118, 110)); // Deep Teal
        topPanel.setBorder(new EmptyBorder(10, 15, 10, 15));

        JLabel titleLbl = new JLabel("Audit Trail & Activity History (LinkedList<StudentActivity>)");
        titleLbl.setFont(new Font("SansSerif", Font.BOLD, 16));
        titleLbl.setForeground(Color.WHITE);
        topPanel.add(titleLbl, BorderLayout.WEST);

        add(topPanel, BorderLayout.NORTH);

        // Control Toolbar
        JPanel toolbar = new JPanel(new FlowLayout(FlowLayout.LEFT, 15, 8));
        toolbar.setBackground(Color.WHITE);
        toolbar.setBorder(BorderFactory.createLineBorder(new Color(203, 213, 225)));

        toolbar.add(new JLabel("View Mode:"));
        cmbViewMode = new JComboBox<>(new String[]{"System-Wide Audit Log", "Individual Student History"});
        cmbViewMode.addActionListener(e -> toggleViewMode());
        toolbar.add(cmbViewMode);

        JLabel lblId = new JLabel("Student ID:");
        txtStudentId = new JTextField(12);
        txtStudentId.setEnabled(false);
        toolbar.add(lblId);
        toolbar.add(txtStudentId);

        JButton btnFetch = new JButton("Load History");
        btnFetch.setBackground(new Color(15, 118, 110));
        btnFetch.setForeground(Color.BLACK);
        btnFetch.setFont(new Font("SansSerif", Font.BOLD, 12));
        btnFetch.addActionListener(e -> executeLoad());
        toolbar.add(btnFetch);

        JButton btnAddCustomNote = new JButton("Log Custom Activity");
        btnAddCustomNote.addActionListener(e -> handleAddCustomActivity());
        toolbar.add(btnAddCustomNote);

        add(toolbar, BorderLayout.BEFORE_FIRST_LINE);

        // Center Table
        JPanel tableContainer = new JPanel(new BorderLayout(5, 5));
        tableContainer.setBackground(Color.WHITE);
        tableContainer.setBorder(BorderFactory.createTitledBorder(
                BorderFactory.createLineBorder(new Color(203, 213, 225)),
                "Chronological Event Stream",
                TitledBorder.LEFT,
                TitledBorder.TOP,
                new Font("SansSerif", Font.BOLD, 13),
                new Color(15, 118, 110)
        ));

        String[] cols = {"Timestamp", "Activity Category", "Event Description"};
        tableModel = new DefaultTableModel(cols, 0) {
            @Override
            public boolean isCellEditable(int row, int col) {
                return false;
            }
        };

        activityTable = new JTable(tableModel);
        activityTable.setRowHeight(24);
        activityTable.getTableHeader().setFont(new Font("SansSerif", Font.BOLD, 12));
        activityTable.getColumnModel().getColumn(0).setPreferredWidth(160);
        activityTable.getColumnModel().getColumn(1).setPreferredWidth(200);
        activityTable.getColumnModel().getColumn(2).setPreferredWidth(450);

        tableContainer.add(new JScrollPane(activityTable), BorderLayout.CENTER);

        // Educational Footer
        JPanel footerPanel = new JPanel(new FlowLayout(FlowLayout.LEFT));
        footerPanel.setBackground(new Color(240, 253, 250));
        footerPanel.setBorder(BorderFactory.createLineBorder(new Color(204, 251, 241)));
        JLabel lblEdu = new JLabel("<html><b>Why LinkedList?</b> Activity logs involve frequent sequential append/prepend operations. " +
                "<code>LinkedList</code> provides <i>O(1)</i> insertion without requiring costly array resizing or memory re-allocation.</html>");
        lblEdu.setFont(new Font("SansSerif", Font.PLAIN, 12));
        lblEdu.setForeground(new Color(19, 78, 74));
        footerPanel.add(lblEdu);

        tableContainer.add(footerPanel, BorderLayout.SOUTH);
        add(tableContainer, BorderLayout.CENTER);
    }

    private void toggleViewMode() {
        boolean isStudent = cmbViewMode.getSelectedIndex() == 1;
        txtStudentId.setEnabled(isStudent);
        if (!isStudent) {
            loadGlobalHistory();
        }
    }

    private void executeLoad() {
        if (cmbViewMode.getSelectedIndex() == 0) {
            loadGlobalHistory();
        } else {
            loadStudentHistory();
        }
    }

    public void loadGlobalHistory() {
        tableModel.setRowCount(0);
        List<StudentActivity> list = studentManager.getGlobalActivityLog();
        for (StudentActivity act : list) {
            tableModel.addRow(new Object[]{act.getDateTime(), act.getActivityType(), act.getDescription()});
        }
    }

    private void loadStudentHistory() {
        String id = txtStudentId.getText().trim();
        if (id.isEmpty()) {
            JOptionPane.showMessageDialog(this, "Please enter a Student ID.", "Input Required", JOptionPane.WARNING_MESSAGE);
            return;
        }

        try {
            Student s = studentManager.getStudentById(id);
            tableModel.setRowCount(0);
            List<StudentActivity> history = s.getActivityHistory();
            if (history != null) {
                for (StudentActivity act : history) {
                    tableModel.addRow(new Object[]{act.getDateTime(), act.getActivityType(), act.getDescription()});
                }
            }
        } catch (StudentNotFoundException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage(), "Error", JOptionPane.ERROR_MESSAGE);
        }
    }

    private void handleAddCustomActivity() {
        String[] options = {"Log to Global System", "Log to Specific Student"};
        int choice = JOptionPane.showOptionDialog(this,
                "Select activity destination:",
                "Custom Activity Log",
                JOptionPane.DEFAULT_OPTION,
                JOptionPane.QUESTION_MESSAGE,
                null, options, options[0]);

        if (choice == 0) {
            String note = JOptionPane.showInputDialog(this, "Enter system event description:", "System Log", JOptionPane.PLAIN_MESSAGE);
            if (note != null && !note.trim().isEmpty()) {
                studentManager.logGlobalActivity("Manual Note", note.trim());
                loadGlobalHistory();
            }
        } else if (choice == 1) {
            String sId = JOptionPane.showInputDialog(this, "Enter Student ID:", "Student Log", JOptionPane.PLAIN_MESSAGE);
            if (sId != null && !sId.trim().isEmpty()) {
                try {
                    Student s = studentManager.getStudentById(sId.trim());
                    String note = JOptionPane.showInputDialog(this, "Enter activity note for " + s.getName() + ":", "Student Note", JOptionPane.PLAIN_MESSAGE);
                    if (note != null && !note.trim().isEmpty()) {
                        s.addActivity("Administrative Note", note.trim());
                        studentManager.logGlobalActivity("Student Note Added", "Added note for " + s.getStudentId() + ": " + note.trim());
                        if (cmbViewMode.getSelectedIndex() == 1) {
                            txtStudentId.setText(s.getStudentId());
                            loadStudentHistory();
                        } else {
                            loadGlobalHistory();
                        }
                    }
                } catch (StudentNotFoundException ex) {
                    JOptionPane.showMessageDialog(this, ex.getMessage(), "Error", JOptionPane.ERROR_MESSAGE);
                }
            }
        }
    }
}
