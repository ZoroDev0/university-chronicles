package gui;

import exception.*;
import manager.StudentManager;
import model.Department;
import model.Student;
import model.StudentActivity;

import javax.swing.*;
import javax.swing.border.EmptyBorder;
import javax.swing.border.TitledBorder;
import javax.swing.table.DefaultTableModel;
import java.awt.*;
import java.util.List;

/**
 * Student Management Panel implementing full CRUD operations.
 * Demonstrates:
 * - GUI Form design (GridBagLayout, BorderLayout)
 * - JTable integration with DefaultTableModel
 * - Event Handling (ActionListener, ListSelectionListener)
 * - Granular Exception Handling (try-catch-finally, specific custom exception handling)
 * - User-friendly dialogs via JOptionPane
 */
public class StudentPanel extends JPanel {

    private final StudentManager studentManager;
    private final MainFrame mainFrame;

    // Form fields
    private JTextField txtStudentId;
    private JTextField txtName;
    private JTextField txtAge;
    private JComboBox<String> cmbGender;
    private JTextField txtEmail;
    private JTextField txtPhone;
    private JTextField txtAddress;
    private JComboBox<String> cmbDepartment;
    private JComboBox<Integer> cmbSemester;
    private JTextField txtCGPA;

    // Table
    private JTable studentTable;
    private DefaultTableModel tableModel;

    public StudentPanel(StudentManager studentManager, MainFrame mainFrame) {
        this.studentManager = studentManager;
        this.mainFrame = mainFrame;

        setLayout(new BorderLayout(10, 10));
        setBorder(new EmptyBorder(10, 10, 10, 10));
        setBackground(new Color(245, 247, 250));

        initComponents();
        refreshTable();
    }

    private void initComponents() {
        // TOP: Title Banner
        JPanel topPanel = new JPanel(new BorderLayout());
        topPanel.setBackground(new Color(30, 58, 138));
        topPanel.setBorder(new EmptyBorder(10, 15, 10, 15));

        JLabel titleLbl = new JLabel("Student Registration & Records Management (CRUD Operations)");
        titleLbl.setFont(new Font("SansSerif", Font.BOLD, 16));
        titleLbl.setForeground(Color.WHITE);
        topPanel.add(titleLbl, BorderLayout.WEST);

        add(topPanel, BorderLayout.NORTH);

        // SPLIT / DUAL PANE: Left = Form, Right = Table + Actions
        JSplitPane splitPane = new JSplitPane(JSplitPane.HORIZONTAL_SPLIT);
        splitPane.setResizeWeight(0.35);
        splitPane.setContinuousLayout(true);

        // Left Panel: Form
        JPanel formContainer = createFormPanel();
        splitPane.setLeftComponent(formContainer);

        // Right Panel: Table + Quick actions
        JPanel tableContainer = createTablePanel();
        splitPane.setRightComponent(tableContainer);

        add(splitPane, BorderLayout.CENTER);
    }

    private JPanel createFormPanel() {
        JPanel panel = new JPanel(new BorderLayout(5, 5));
        panel.setBackground(Color.WHITE);
        panel.setBorder(BorderFactory.createTitledBorder(
                BorderFactory.createLineBorder(new Color(203, 213, 225)),
                "Student Details",
                TitledBorder.LEFT,
                TitledBorder.TOP,
                new Font("SansSerif", Font.BOLD, 13),
                new Color(30, 58, 138)
        ));

        JPanel formGrid = new JPanel(new GridBagLayout());
        formGrid.setBackground(Color.WHITE);
        formGrid.setBorder(new EmptyBorder(10, 10, 10, 10));

        GridBagConstraints gbc = new GridBagConstraints();
        gbc.fill = GridBagConstraints.HORIZONTAL;
        gbc.insets = new Insets(4, 4, 4, 4);

        txtStudentId = new JTextField(15);
        txtName = new JTextField(15);
        txtAge = new JTextField(15);
        cmbGender = new JComboBox<>(new String[]{"Male", "Female", "Other"});
        txtEmail = new JTextField(15);
        txtPhone = new JTextField(15);
        txtAddress = new JTextField(15);

        cmbDepartment = new JComboBox<>(Department.DEPARTMENT_NAMES);
        cmbSemester = new JComboBox<>(new Integer[]{1, 2, 3, 4, 5, 6, 7, 8});
        txtCGPA = new JTextField(15);

        int row = 0;
        addFormField(formGrid, gbc, row++, "Student ID *:", txtStudentId);
        addFormField(formGrid, gbc, row++, "Full Name *:", txtName);
        addFormField(formGrid, gbc, row++, "Age * (16-60):", txtAge);
        addFormField(formGrid, gbc, row++, "Gender:", cmbGender);
        addFormField(formGrid, gbc, row++, "Email *:", txtEmail);
        addFormField(formGrid, gbc, row++, "Phone * (10 Digits):", txtPhone);
        addFormField(formGrid, gbc, row++, "Address:", txtAddress);
        addFormField(formGrid, gbc, row++, "Department *:", cmbDepartment);
        addFormField(formGrid, gbc, row++, "Semester (1-8):", cmbSemester);
        addFormField(formGrid, gbc, row++, "CGPA * (0.0-10.0):", txtCGPA);

        panel.add(new JScrollPane(formGrid), BorderLayout.CENTER);

        // Form Buttons
        JPanel btnPanel = new JPanel(new GridLayout(2, 2, 8, 8));
        btnPanel.setBackground(Color.WHITE);
        btnPanel.setBorder(new EmptyBorder(10, 10, 10, 10));

        JButton btnAdd = new JButton("Add Student");
        btnAdd.setBackground(new Color(22, 163, 74));
        btnAdd.setForeground(Color.BLACK);
        btnAdd.setFont(new Font("SansSerif", Font.BOLD, 12));
        btnAdd.addActionListener(e -> handleAddStudent());

        JButton btnUpdate = new JButton("Update Student");
        btnUpdate.setBackground(new Color(37, 99, 235));
        btnUpdate.setForeground(Color.BLACK);
        btnUpdate.setFont(new Font("SansSerif", Font.BOLD, 12));
        btnUpdate.addActionListener(e -> handleUpdateStudent());

        JButton btnDelete = new JButton("Delete Student");
        btnDelete.setBackground(new Color(220, 38, 38));
        btnDelete.setForeground(Color.BLACK);
        btnDelete.setFont(new Font("SansSerif", Font.BOLD, 12));
        btnDelete.addActionListener(e -> handleDeleteStudent());

        JButton btnClear = new JButton("Clear Fields");
        btnClear.setFont(new Font("SansSerif", Font.PLAIN, 12));
        btnClear.addActionListener(e -> clearFields());

        btnPanel.add(btnAdd);
        btnPanel.add(btnUpdate);
        btnPanel.add(btnDelete);
        btnPanel.add(btnClear);

        panel.add(btnPanel, BorderLayout.SOUTH);
        return panel;
    }

    private void addFormField(JPanel panel, GridBagConstraints gbc, int row, String label, JComponent comp) {
        gbc.gridx = 0;
        gbc.gridy = row;
        gbc.weightx = 0.3;
        JLabel lbl = new JLabel(label);
        lbl.setFont(new Font("SansSerif", Font.PLAIN, 12));
        panel.add(lbl, gbc);

        gbc.gridx = 1;
        gbc.weightx = 0.7;
        panel.add(comp, gbc);
    }

    private JPanel createTablePanel() {
        JPanel panel = new JPanel(new BorderLayout(5, 5));
        panel.setBackground(Color.WHITE);
        panel.setBorder(BorderFactory.createTitledBorder(
                BorderFactory.createLineBorder(new Color(203, 213, 225)),
                "Enrolled Students Directory (ArrayList<Student>)",
                TitledBorder.LEFT,
                TitledBorder.TOP,
                new Font("SansSerif", Font.BOLD, 13),
                new Color(30, 58, 138)
        ));

        String[] columns = {"ID", "Name", "Age", "Department", "Sem", "CGPA", "Email", "Phone"};
        tableModel = new DefaultTableModel(columns, 0) {
            @Override
            public boolean isCellEditable(int row, int col) {
                return false;
            }
        };

        studentTable = new JTable(tableModel);
        studentTable.setRowHeight(24);
        studentTable.setSelectionMode(ListSelectionModel.SINGLE_SELECTION);
        studentTable.getTableHeader().setFont(new Font("SansSerif", Font.BOLD, 12));

        // When table row is clicked, load values into form
        studentTable.getSelectionModel().addListSelectionListener(e -> {
            if (!e.getValueIsAdjusting() && studentTable.getSelectedRow() != -1) {
                populateFormFromSelectedRow();
            }
        });

        JScrollPane scrollPane = new JScrollPane(studentTable);
        panel.add(scrollPane, BorderLayout.CENTER);

        // Bottom action toolbar for Table
        JPanel toolBar = new JPanel(new FlowLayout(FlowLayout.RIGHT, 10, 5));
        toolBar.setBackground(Color.WHITE);

        JButton btnViewHistory = new JButton("View Student Activity Log");
        btnViewHistory.addActionListener(e -> viewSelectedStudentHistory());

        JButton btnRefresh = new JButton("Refresh Table");
        btnRefresh.addActionListener(e -> refreshTable());

        toolBar.add(btnViewHistory);
        toolBar.add(btnRefresh);

        panel.add(toolBar, BorderLayout.SOUTH);
        return panel;
    }

    private void handleAddStudent() {
        try {
            Student s = extractStudentFromForm();
            studentManager.addStudent(s);

            JOptionPane.showMessageDialog(this,
                    "Student " + s.getName() + " (" + s.getStudentId() + ") registered successfully!",
                    "Success", JOptionPane.INFORMATION_MESSAGE);

            clearFields();
            refreshTable();
            mainFrame.notifyDataChanged();

        } catch (DuplicateStudentException ex) {
            JOptionPane.showMessageDialog(this,
                    ex.getMessage(),
                    "Duplicate Student Error", JOptionPane.WARNING_MESSAGE);
        } catch (InvalidCGPAException ex) {
            JOptionPane.showMessageDialog(this,
                    ex.getMessage(),
                    "Invalid CGPA Error", JOptionPane.ERROR_MESSAGE);
        } catch (InvalidStudentIdException ex) {
            JOptionPane.showMessageDialog(this,
                    ex.getMessage(),
                    "Invalid Student ID Error", JOptionPane.ERROR_MESSAGE);
        } catch (InvalidStudentDataException ex) {
            JOptionPane.showMessageDialog(this,
                    ex.getMessage(),
                    "Data Validation Error", JOptionPane.ERROR_MESSAGE);
        } catch (NumberFormatException ex) {
            JOptionPane.showMessageDialog(this,
                    "Please ensure Age and CGPA contain valid numbers.",
                    "Number Format Error", JOptionPane.ERROR_MESSAGE);
        }
    }

    private void handleUpdateStudent() {
        try {
            Student s = extractStudentFromForm();
            studentManager.updateStudent(s);

            JOptionPane.showMessageDialog(this,
                    "Student " + s.getStudentId() + " updated successfully!",
                    "Success", JOptionPane.INFORMATION_MESSAGE);

            refreshTable();
            mainFrame.notifyDataChanged();

        } catch (StudentNotFoundException ex) {
            JOptionPane.showMessageDialog(this,
                    ex.getMessage(),
                    "Student Not Found", JOptionPane.ERROR_MESSAGE);
        } catch (InvalidStudentDataException ex) {
            JOptionPane.showMessageDialog(this,
                    ex.getMessage(),
                    "Validation Error", JOptionPane.ERROR_MESSAGE);
        } catch (NumberFormatException ex) {
            JOptionPane.showMessageDialog(this,
                    "Please enter valid numeric values for Age and CGPA.",
                    "Input Error", JOptionPane.ERROR_MESSAGE);
        }
    }

    private void handleDeleteStudent() {
        String id = txtStudentId.getText().trim();
        if (id.isEmpty()) {
            JOptionPane.showMessageDialog(this,
                    "Please select or enter the Student ID to delete.",
                    "Missing ID", JOptionPane.WARNING_MESSAGE);
            return;
        }

        int choice = JOptionPane.showConfirmDialog(this,
                "Are you sure you want to permanently delete Student '" + id + "'?\nThis will remove the student from ArrayList, HashMap, and TreeMap.",
                "Confirm Deletion",
                JOptionPane.YES_NO_OPTION,
                JOptionPane.WARNING_MESSAGE);

        if (choice == JOptionPane.YES_OPTION) {
            try {
                studentManager.deleteStudent(id);
                JOptionPane.showMessageDialog(this,
                        "Student '" + id + "' deleted successfully.",
                        "Deleted", JOptionPane.INFORMATION_MESSAGE);
                clearFields();
                refreshTable();
                mainFrame.notifyDataChanged();
            } catch (StudentNotFoundException ex) {
                JOptionPane.showMessageDialog(this,
                        ex.getMessage(),
                        "Not Found", JOptionPane.ERROR_MESSAGE);
            }
        }
    }

    private Student extractStudentFromForm() throws InvalidStudentDataException {
        String id = txtStudentId.getText().trim();
        String name = txtName.getText().trim();
        String ageStr = txtAge.getText().trim();
        String gender = (String) cmbGender.getSelectedItem();
        String email = txtEmail.getText().trim();
        String phone = txtPhone.getText().trim();
        String address = txtAddress.getText().trim();
        String dept = (String) cmbDepartment.getSelectedItem();
        Integer sem = (Integer) cmbSemester.getSelectedItem();
        String cgpaStr = txtCGPA.getText().trim();

        if (ageStr.isEmpty()) throw new InvalidStudentDataException("Age cannot be empty.");
        if (cgpaStr.isEmpty()) throw new InvalidStudentDataException("CGPA cannot be empty.");

        int age = Integer.parseInt(ageStr);
        double cgpa = Double.parseDouble(cgpaStr);
        int semester = (sem != null) ? sem : 1;

        return new Student(id, name, age, gender, email, phone, address, dept, semester, cgpa);
    }

    private void populateFormFromSelectedRow() {
        int row = studentTable.getSelectedRow();
        if (row >= 0) {
            String id = (String) tableModel.getValueAt(row, 0);
            try {
                // Fast O(1) lookup using HashMap!
                Student s = studentManager.getStudentById(id);
                txtStudentId.setText(s.getStudentId());
                txtName.setText(s.getName());
                txtAge.setText(String.valueOf(s.getAge()));
                cmbGender.setSelectedItem(s.getGender());
                txtEmail.setText(s.getEmail());
                txtPhone.setText(s.getPhone());
                txtAddress.setText(s.getAddress());
                cmbDepartment.setSelectedItem(s.getDepartment());
                cmbSemester.setSelectedItem(s.getSemester());
                txtCGPA.setText(String.format("%.2f", s.getCgpa()));
            } catch (StudentNotFoundException ignored) {
            }
        }
    }

    private void viewSelectedStudentHistory() {
        String id = txtStudentId.getText().trim();
        if (id.isEmpty()) {
            JOptionPane.showMessageDialog(this,
                    "Please select a student from the table first.",
                    "No Student Selected", JOptionPane.INFORMATION_MESSAGE);
            return;
        }

        try {
            Student s = studentManager.getStudentById(id);
            List<StudentActivity> history = s.getActivityHistory();

            StringBuilder sb = new StringBuilder();
            sb.append("Activity History for ").append(s.getName()).append(" (").append(s.getStudentId()).append("):\n\n");
            if (history == null || history.isEmpty()) {
                sb.append("No activity recorded.");
            } else {
                for (StudentActivity act : history) {
                    sb.append("• ").append(act.getDateTime()).append(" — ")
                            .append(act.getActivityType()).append(": ")
                            .append(act.getDescription()).append("\n");
                }
            }

            JTextArea textArea = new JTextArea(sb.toString(), 15, 45);
            textArea.setEditable(false);
            textArea.setFont(new Font("Monospaced", Font.PLAIN, 12));
            JOptionPane.showMessageDialog(this, new JScrollPane(textArea),
                    "Student History (LinkedList)", JOptionPane.PLAIN_MESSAGE);

        } catch (StudentNotFoundException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage(), "Error", JOptionPane.ERROR_MESSAGE);
        }
    }

    public void refreshTable() {
        tableModel.setRowCount(0);
        List<Student> students = studentManager.getAllStudents();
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

    public void clearFields() {
        txtStudentId.setText("");
        txtName.setText("");
        txtAge.setText("");
        cmbGender.setSelectedIndex(0);
        txtEmail.setText("");
        txtPhone.setText("");
        txtAddress.setText("");
        cmbDepartment.setSelectedIndex(0);
        cmbSemester.setSelectedIndex(0);
        txtCGPA.setText("");
        studentTable.clearSelection();
    }
}
