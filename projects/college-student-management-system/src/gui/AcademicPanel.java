package gui;

import exception.InvalidStudentDataException;
import exception.StudentNotFoundException;
import manager.AcademicManager;
import manager.CourseManager;
import manager.StudentManager;
import model.AcademicRecord;
import model.Course;
import model.Student;

import javax.swing.*;
import javax.swing.border.EmptyBorder;
import javax.swing.border.TitledBorder;
import javax.swing.event.DocumentEvent;
import javax.swing.event.DocumentListener;
import javax.swing.table.DefaultTableModel;
import java.awt.*;
import java.util.List;

/**
 * Academic Records & Grading Management Panel.
 * Demonstrates:
 * - Dynamic Grade calculation based on numeric marks rubric
 * - Real-time UI updates via DocumentListener
 * - Linking Students, Courses, and Grades
 * - Automatic CGPA recomputation across collections
 */
public class AcademicPanel extends JPanel {

    private final AcademicManager academicManager;
    private final StudentManager studentManager;
    private final CourseManager courseManager;
    private final MainFrame mainFrame;

    // Form inputs
    private JTextField txtStudentId;
    private JTextField txtCourseId;
    private JComboBox<Integer> cmbSemester;
    private JTextField txtMarks;
    private JLabel lblCalculatedGrade;
    private JLabel lblCalculatedGP;

    // Filter & Table
    private JTextField txtFilterStudentId;
    private JTable recordTable;
    private DefaultTableModel tableModel;

    public AcademicPanel(AcademicManager academicManager, StudentManager studentManager,
                         CourseManager courseManager, MainFrame mainFrame) {
        this.academicManager = academicManager;
        this.studentManager = studentManager;
        this.courseManager = courseManager;
        this.mainFrame = mainFrame;

        setLayout(new BorderLayout(10, 10));
        setBorder(new EmptyBorder(10, 10, 10, 10));
        setBackground(new Color(245, 247, 250));

        initComponents();
        refreshTable();
    }

    private void initComponents() {
        JPanel topPanel = new JPanel(new BorderLayout());
        topPanel.setBackground(new Color(217, 119, 6)); // Amber / Warm Orange
        topPanel.setBorder(new EmptyBorder(10, 15, 10, 15));

        JLabel titleLbl = new JLabel("Academic Records, Course Grading & CGPA Computation");
        titleLbl.setFont(new Font("SansSerif", Font.BOLD, 16));
        titleLbl.setForeground(Color.WHITE);
        topPanel.add(titleLbl, BorderLayout.WEST);

        add(topPanel, BorderLayout.NORTH);

        JSplitPane splitPane = new JSplitPane(JSplitPane.HORIZONTAL_SPLIT);
        splitPane.setResizeWeight(0.35);

        // Form Panel
        JPanel formPanel = createFormPanel();
        splitPane.setLeftComponent(formPanel);

        // Table Panel
        JPanel tablePanel = createTablePanel();
        splitPane.setRightComponent(tablePanel);

        add(splitPane, BorderLayout.CENTER);
    }

    private JPanel createFormPanel() {
        JPanel panel = new JPanel(new BorderLayout(5, 5));
        panel.setBackground(Color.WHITE);
        panel.setBorder(BorderFactory.createTitledBorder(
                BorderFactory.createLineBorder(new Color(203, 213, 225)),
                "Enter / Update Academic Record",
                TitledBorder.LEFT,
                TitledBorder.TOP,
                new Font("SansSerif", Font.BOLD, 13),
                new Color(217, 119, 6)
        ));

        JPanel formGrid = new JPanel(new GridBagLayout());
        formGrid.setBackground(Color.WHITE);
        formGrid.setBorder(new EmptyBorder(10, 10, 10, 10));

        GridBagConstraints gbc = new GridBagConstraints();
        gbc.fill = GridBagConstraints.HORIZONTAL;
        gbc.insets = new Insets(6, 6, 6, 6);

        txtStudentId = new JTextField(15);
        txtCourseId = new JTextField(15);
        cmbSemester = new JComboBox<>(new Integer[]{1, 2, 3, 4, 5, 6, 7, 8});
        txtMarks = new JTextField(15);

        lblCalculatedGrade = new JLabel("—");
        lblCalculatedGrade.setFont(new Font("SansSerif", Font.BOLD, 16));
        lblCalculatedGrade.setForeground(new Color(22, 163, 74));

        lblCalculatedGP = new JLabel("—");
        lblCalculatedGP.setFont(new Font("SansSerif", Font.BOLD, 16));
        lblCalculatedGP.setForeground(new Color(37, 99, 235));

        // Real-time marks calculation listener
        txtMarks.getDocument().addDocumentListener(new DocumentListener() {
            @Override
            public void insertUpdate(DocumentEvent e) { updateGradePreview(); }
            @Override
            public void removeUpdate(DocumentEvent e) { updateGradePreview(); }
            @Override
            public void changedUpdate(DocumentEvent e) { updateGradePreview(); }
        });

        int row = 0;
        addFormField(formGrid, gbc, row++, "Student ID *:", txtStudentId);
        addFormField(formGrid, gbc, row++, "Course ID *:", txtCourseId);
        addFormField(formGrid, gbc, row++, "Semester (1-8):", cmbSemester);
        addFormField(formGrid, gbc, row++, "Marks * (0 - 100):", txtMarks);
        addFormField(formGrid, gbc, row++, "Calculated Grade:", lblCalculatedGrade);
        addFormField(formGrid, gbc, row++, "Grade Point (10.0 scale):", lblCalculatedGP);

        panel.add(formGrid, BorderLayout.CENTER);

        // Buttons
        JPanel btnPanel = new JPanel(new GridLayout(2, 2, 8, 8));
        btnPanel.setBackground(Color.WHITE);
        btnPanel.setBorder(new EmptyBorder(10, 10, 10, 10));

        JButton btnAdd = new JButton("Add Record");
        btnAdd.setBackground(new Color(22, 163, 74));
        btnAdd.setForeground(Color.BLACK);
        btnAdd.setFont(new Font("SansSerif", Font.BOLD, 12));
        btnAdd.addActionListener(e -> handleAddRecord());

        JButton btnUpdate = new JButton("Update Record");
        btnUpdate.setBackground(new Color(37, 99, 235));
        btnUpdate.setForeground(Color.BLACK);
        btnUpdate.setFont(new Font("SansSerif", Font.BOLD, 12));
        btnUpdate.addActionListener(e -> handleUpdateRecord());

        JButton btnDelete = new JButton("Delete Record");
        btnDelete.setBackground(new Color(220, 38, 38));
        btnDelete.setForeground(Color.BLACK);
        btnDelete.setFont(new Font("SansSerif", Font.BOLD, 12));
        btnDelete.addActionListener(e -> handleDeleteRecord());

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
        gbc.weightx = 0.4;
        JLabel lbl = new JLabel(label);
        lbl.setFont(new Font("SansSerif", Font.PLAIN, 12));
        panel.add(lbl, gbc);

        gbc.gridx = 1;
        gbc.weightx = 0.6;
        panel.add(comp, gbc);
    }

    private JPanel createTablePanel() {
        JPanel panel = new JPanel(new BorderLayout(5, 5));
        panel.setBackground(Color.WHITE);
        panel.setBorder(BorderFactory.createTitledBorder(
                BorderFactory.createLineBorder(new Color(203, 213, 225)),
                "Academic Records & Transcripts",
                TitledBorder.LEFT,
                TitledBorder.TOP,
                new Font("SansSerif", Font.BOLD, 13),
                new Color(217, 119, 6)
        ));

        // Top Filter Bar
        JPanel filterBar = new JPanel(new FlowLayout(FlowLayout.LEFT, 10, 5));
        filterBar.setBackground(Color.WHITE);

        filterBar.add(new JLabel("Filter by Student ID:"));
        txtFilterStudentId = new JTextField(12);
        filterBar.add(txtFilterStudentId);

        JButton btnFilter = new JButton("Filter");
        btnFilter.addActionListener(e -> handleFilter());
        filterBar.add(btnFilter);

        JButton btnShowAll = new JButton("Show All");
        btnShowAll.addActionListener(e -> {
            txtFilterStudentId.setText("");
            refreshTable();
        });
        filterBar.add(btnShowAll);

        panel.add(filterBar, BorderLayout.NORTH);

        // Table
        String[] cols = {"Student ID", "Student Name", "Course ID", "Course Name", "Sem", "Marks", "Grade", "GP"};
        tableModel = new DefaultTableModel(cols, 0) {
            @Override
            public boolean isCellEditable(int row, int col) {
                return false;
            }
        };

        recordTable = new JTable(tableModel);
        recordTable.setRowHeight(24);
        recordTable.setSelectionMode(ListSelectionModel.SINGLE_SELECTION);
        recordTable.getTableHeader().setFont(new Font("SansSerif", Font.BOLD, 12));

        recordTable.getSelectionModel().addListSelectionListener(e -> {
            if (!e.getValueIsAdjusting() && recordTable.getSelectedRow() != -1) {
                populateFormFromSelectedRow();
            }
        });

        panel.add(new JScrollPane(recordTable), BorderLayout.CENTER);
        return panel;
    }

    private void updateGradePreview() {
        String marksText = txtMarks.getText().trim();
        if (marksText.isEmpty()) {
            lblCalculatedGrade.setText("—");
            lblCalculatedGP.setText("—");
            return;
        }
        try {
            double marks = Double.parseDouble(marksText);
            if (marks >= 0.0 && marks <= 100.0) {
                String grade = AcademicRecord.calculateGrade(marks);
                double gp = AcademicRecord.calculateGradePoint(marks);
                lblCalculatedGrade.setText(grade);
                lblCalculatedGP.setText(String.format("%.1f", gp));
            } else {
                lblCalculatedGrade.setText("Invalid");
                lblCalculatedGP.setText("—");
            }
        } catch (NumberFormatException ignored) {
            lblCalculatedGrade.setText("Invalid");
            lblCalculatedGP.setText("—");
        }
    }

    private void handleAddRecord() {
        try {
            String sId = txtStudentId.getText().trim();
            String cId = txtCourseId.getText().trim();
            int sem = (int) cmbSemester.getSelectedItem();
            String marksStr = txtMarks.getText().trim();

            if (marksStr.isEmpty()) {
                throw new InvalidStudentDataException("Marks cannot be empty.");
            }

            double marks = Double.parseDouble(marksStr);
            AcademicRecord record = new AcademicRecord(sId, cId, sem, marks);

            academicManager.addRecord(record);

            JOptionPane.showMessageDialog(this,
                    "Academic Record added successfully!\nStudent CGPA has been recalculated.",
                    "Success", JOptionPane.INFORMATION_MESSAGE);

            clearFields();
            refreshTable();
            mainFrame.notifyDataChanged();

        } catch (StudentNotFoundException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage(), "Student Not Found", JOptionPane.ERROR_MESSAGE);
        } catch (InvalidStudentDataException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage(), "Validation Error", JOptionPane.ERROR_MESSAGE);
        } catch (NumberFormatException ex) {
            JOptionPane.showMessageDialog(this, "Please enter a valid numeric value for marks (0-100).", "Input Error", JOptionPane.ERROR_MESSAGE);
        }
    }

    private void handleUpdateRecord() {
        try {
            String sId = txtStudentId.getText().trim();
            String cId = txtCourseId.getText().trim();
            int sem = (int) cmbSemester.getSelectedItem();
            String marksStr = txtMarks.getText().trim();

            if (marksStr.isEmpty()) {
                throw new InvalidStudentDataException("Marks cannot be empty.");
            }

            double marks = Double.parseDouble(marksStr);
            academicManager.updateRecord(sId, cId, sem, marks);

            JOptionPane.showMessageDialog(this,
                    "Academic Record updated successfully!\nStudent CGPA recomputed.",
                    "Updated", JOptionPane.INFORMATION_MESSAGE);

            refreshTable();
            mainFrame.notifyDataChanged();

        } catch (StudentNotFoundException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage(), "Student Not Found", JOptionPane.ERROR_MESSAGE);
        } catch (InvalidStudentDataException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage(), "Error", JOptionPane.ERROR_MESSAGE);
        } catch (NumberFormatException ex) {
            JOptionPane.showMessageDialog(this, "Invalid number for marks.", "Error", JOptionPane.ERROR_MESSAGE);
        }
    }

    private void handleDeleteRecord() {
        String sId = txtStudentId.getText().trim();
        String cId = txtCourseId.getText().trim();
        int sem = (int) cmbSemester.getSelectedItem();

        if (sId.isEmpty() || cId.isEmpty()) {
            JOptionPane.showMessageDialog(this, "Please select an Academic Record to delete.", "Warning", JOptionPane.WARNING_MESSAGE);
            return;
        }

        int choice = JOptionPane.showConfirmDialog(this,
                "Delete academic record for " + sId + " in course " + cId + " (Sem " + sem + ")?",
                "Confirm Delete", JOptionPane.YES_NO_OPTION);

        if (choice == JOptionPane.YES_OPTION) {
            try {
                academicManager.deleteRecord(sId, cId, sem);
                JOptionPane.showMessageDialog(this, "Record deleted and CGPA updated.", "Deleted", JOptionPane.INFORMATION_MESSAGE);
                clearFields();
                refreshTable();
                mainFrame.notifyDataChanged();
            } catch (Exception ex) {
                JOptionPane.showMessageDialog(this, ex.getMessage(), "Error", JOptionPane.ERROR_MESSAGE);
            }
        }
    }

    private void handleFilter() {
        String query = txtFilterStudentId.getText().trim();
        if (query.isEmpty()) {
            refreshTable();
            return;
        }

        tableModel.setRowCount(0);
        List<AcademicRecord> filtered = academicManager.getRecordsByStudent(query);
        for (AcademicRecord r : filtered) {
            addRecordRow(r);
        }
    }

    private void populateFormFromSelectedRow() {
        int row = recordTable.getSelectedRow();
        if (row >= 0) {
            txtStudentId.setText((String) tableModel.getValueAt(row, 0));
            txtCourseId.setText((String) tableModel.getValueAt(row, 2));
            cmbSemester.setSelectedItem((Integer) tableModel.getValueAt(row, 4));
            txtMarks.setText(String.valueOf(tableModel.getValueAt(row, 5)));
            updateGradePreview();
        }
    }

    public void refreshTable() {
        tableModel.setRowCount(0);
        List<AcademicRecord> records = academicManager.getAllRecords();
        for (AcademicRecord r : records) {
            addRecordRow(r);
        }
    }

    private void addRecordRow(AcademicRecord r) {
        String sName = "Unknown";
        try {
            Student s = studentManager.getStudentById(r.getStudentId());
            sName = s.getName();
        } catch (StudentNotFoundException ignored) {}

        Course c = courseManager.getCourseById(r.getCourseId());
        String cName = (c != null) ? c.getCourseName() : "Unknown Course";

        tableModel.addRow(new Object[]{
                r.getStudentId(),
                sName,
                r.getCourseId(),
                cName,
                r.getSemester(),
                r.getMarks(),
                r.getGrade(),
                r.getGradePoint()
        });
    }

    public void clearFields() {
        txtStudentId.setText("");
        txtCourseId.setText("");
        cmbSemester.setSelectedIndex(0);
        txtMarks.setText("");
        lblCalculatedGrade.setText("—");
        lblCalculatedGP.setText("—");
        recordTable.clearSelection();
    }
}
