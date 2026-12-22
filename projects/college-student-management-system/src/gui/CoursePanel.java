package gui;

import exception.InvalidStudentDataException;
import manager.CourseManager;
import model.Course;
import model.Department;

import javax.swing.*;
import javax.swing.border.EmptyBorder;
import javax.swing.border.TitledBorder;
import javax.swing.table.DefaultTableModel;
import java.awt.*;
import java.util.List;

/**
 * Course Management Panel supporting Course CRUD operations.
 * Demonstrates: ArrayList<Course> and HashMap<String, Course> management in Swing.
 */
public class CoursePanel extends JPanel {

    private final CourseManager courseManager;
    private final MainFrame mainFrame;

    // Form fields
    private JTextField txtCourseId;
    private JTextField txtCourseName;
    private JSpinner spCredits;
    private JComboBox<String> cmbDepartment;
    private JComboBox<Integer> cmbSemester;

    // Table
    private JTable courseTable;
    private DefaultTableModel tableModel;

    public CoursePanel(CourseManager courseManager, MainFrame mainFrame) {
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
        topPanel.setBackground(new Color(13, 148, 136)); // Teal
        topPanel.setBorder(new EmptyBorder(10, 15, 10, 15));

        JLabel titleLbl = new JLabel("Course Catalog & Curriculum Management");
        titleLbl.setFont(new Font("SansSerif", Font.BOLD, 16));
        titleLbl.setForeground(Color.WHITE);
        topPanel.add(titleLbl, BorderLayout.WEST);

        add(topPanel, BorderLayout.NORTH);

        JSplitPane splitPane = new JSplitPane(JSplitPane.HORIZONTAL_SPLIT);
        splitPane.setResizeWeight(0.35);

        // Left: Form
        JPanel formPanel = createFormPanel();
        splitPane.setLeftComponent(formPanel);

        // Right: Table
        JPanel tablePanel = createTablePanel();
        splitPane.setRightComponent(tablePanel);

        add(splitPane, BorderLayout.CENTER);
    }

    private JPanel createFormPanel() {
        JPanel panel = new JPanel(new BorderLayout(5, 5));
        panel.setBackground(Color.WHITE);
        panel.setBorder(BorderFactory.createTitledBorder(
                BorderFactory.createLineBorder(new Color(203, 213, 225)),
                "Course Details",
                TitledBorder.LEFT,
                TitledBorder.TOP,
                new Font("SansSerif", Font.BOLD, 13),
                new Color(13, 148, 136)
        ));

        JPanel formGrid = new JPanel(new GridBagLayout());
        formGrid.setBackground(Color.WHITE);
        formGrid.setBorder(new EmptyBorder(10, 10, 10, 10));

        GridBagConstraints gbc = new GridBagConstraints();
        gbc.fill = GridBagConstraints.HORIZONTAL;
        gbc.insets = new Insets(6, 6, 6, 6);

        txtCourseId = new JTextField(15);
        txtCourseName = new JTextField(15);
        spCredits = new JSpinner(new SpinnerNumberModel(3, 1, 6, 1));
        cmbDepartment = new JComboBox<>(Department.DEPARTMENT_NAMES);
        cmbSemester = new JComboBox<>(new Integer[]{1, 2, 3, 4, 5, 6, 7, 8});

        int row = 0;
        addFormField(formGrid, gbc, row++, "Course ID * (e.g. CS303):", txtCourseId);
        addFormField(formGrid, gbc, row++, "Course Title *:", txtCourseName);
        addFormField(formGrid, gbc, row++, "Credits (1-6):", spCredits);
        addFormField(formGrid, gbc, row++, "Department:", cmbDepartment);
        addFormField(formGrid, gbc, row++, "Semester (1-8):", cmbSemester);

        panel.add(formGrid, BorderLayout.CENTER);

        // Buttons
        JPanel btnPanel = new JPanel(new GridLayout(2, 2, 8, 8));
        btnPanel.setBackground(Color.WHITE);
        btnPanel.setBorder(new EmptyBorder(10, 10, 10, 10));

        JButton btnAdd = new JButton("Add Course");
        btnAdd.setBackground(new Color(22, 163, 74));
        btnAdd.setForeground(Color.BLACK);
        btnAdd.setFont(new Font("SansSerif", Font.BOLD, 12));
        btnAdd.addActionListener(e -> handleAddCourse());

        JButton btnUpdate = new JButton("Update Course");
        btnUpdate.setBackground(new Color(37, 99, 235));
        btnUpdate.setForeground(Color.BLACK);
        btnUpdate.setFont(new Font("SansSerif", Font.BOLD, 12));
        btnUpdate.addActionListener(e -> handleUpdateCourse());

        JButton btnDelete = new JButton("Delete Course");
        btnDelete.setBackground(new Color(220, 38, 38));
        btnDelete.setForeground(Color.BLACK);
        btnDelete.setFont(new Font("SansSerif", Font.BOLD, 12));
        btnDelete.addActionListener(e -> handleDeleteCourse());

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
        gbc.weightx = 0.35;
        JLabel lbl = new JLabel(label);
        lbl.setFont(new Font("SansSerif", Font.PLAIN, 12));
        panel.add(lbl, gbc);

        gbc.gridx = 1;
        gbc.weightx = 0.65;
        panel.add(comp, gbc);
    }

    private JPanel createTablePanel() {
        JPanel panel = new JPanel(new BorderLayout(5, 5));
        panel.setBackground(Color.WHITE);
        panel.setBorder(BorderFactory.createTitledBorder(
                BorderFactory.createLineBorder(new Color(203, 213, 225)),
                "Registered Courses (ArrayList<Course>)",
                TitledBorder.LEFT,
                TitledBorder.TOP,
                new Font("SansSerif", Font.BOLD, 13),
                new Color(13, 148, 136)
        ));

        String[] cols = {"Course ID", "Course Name", "Credits", "Department", "Semester"};
        tableModel = new DefaultTableModel(cols, 0) {
            @Override
            public boolean isCellEditable(int row, int col) {
                return false;
            }
        };

        courseTable = new JTable(tableModel);
        courseTable.setRowHeight(24);
        courseTable.setSelectionMode(ListSelectionModel.SINGLE_SELECTION);
        courseTable.getTableHeader().setFont(new Font("SansSerif", Font.BOLD, 12));

        courseTable.getSelectionModel().addListSelectionListener(e -> {
            if (!e.getValueIsAdjusting() && courseTable.getSelectedRow() != -1) {
                populateFormFromSelectedRow();
            }
        });

        panel.add(new JScrollPane(courseTable), BorderLayout.CENTER);

        JPanel bottomBar = new JPanel(new FlowLayout(FlowLayout.RIGHT));
        bottomBar.setBackground(Color.WHITE);
        JButton btnRefresh = new JButton("Refresh Courses");
        btnRefresh.addActionListener(e -> refreshTable());
        bottomBar.add(btnRefresh);

        panel.add(bottomBar, BorderLayout.SOUTH);
        return panel;
    }

    private void handleAddCourse() {
        try {
            String id = txtCourseId.getText().trim();
            String name = txtCourseName.getText().trim();
            int credits = (int) spCredits.getValue();
            String dept = (String) cmbDepartment.getSelectedItem();
            int sem = (int) cmbSemester.getSelectedItem();

            Course course = new Course(id, name, credits, dept, sem);
            courseManager.addCourse(course);

            JOptionPane.showMessageDialog(this,
                    "Course '" + id + " - " + name + "' added successfully!",
                    "Course Added", JOptionPane.INFORMATION_MESSAGE);

            clearFields();
            refreshTable();
            mainFrame.notifyDataChanged();

        } catch (InvalidStudentDataException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage(), "Validation Error", JOptionPane.ERROR_MESSAGE);
        }
    }

    private void handleUpdateCourse() {
        try {
            String id = txtCourseId.getText().trim();
            String name = txtCourseName.getText().trim();
            int credits = (int) spCredits.getValue();
            String dept = (String) cmbDepartment.getSelectedItem();
            int sem = (int) cmbSemester.getSelectedItem();

            Course course = new Course(id, name, credits, dept, sem);
            courseManager.updateCourse(course);

            JOptionPane.showMessageDialog(this,
                    "Course '" + id + "' updated successfully!",
                    "Course Updated", JOptionPane.INFORMATION_MESSAGE);

            refreshTable();
            mainFrame.notifyDataChanged();

        } catch (InvalidStudentDataException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage(), "Error", JOptionPane.ERROR_MESSAGE);
        }
    }

    private void handleDeleteCourse() {
        String id = txtCourseId.getText().trim();
        if (id.isEmpty()) {
            JOptionPane.showMessageDialog(this, "Please select a Course to delete.", "Warning", JOptionPane.WARNING_MESSAGE);
            return;
        }

        int choice = JOptionPane.showConfirmDialog(this,
                "Are you sure you want to delete course " + id + "?",
                "Confirm Delete", JOptionPane.YES_NO_OPTION);

        if (choice == JOptionPane.YES_OPTION) {
            try {
                courseManager.deleteCourse(id);
                JOptionPane.showMessageDialog(this, "Course deleted successfully.", "Deleted", JOptionPane.INFORMATION_MESSAGE);
                clearFields();
                refreshTable();
                mainFrame.notifyDataChanged();
            } catch (InvalidStudentDataException ex) {
                JOptionPane.showMessageDialog(this, ex.getMessage(), "Error", JOptionPane.ERROR_MESSAGE);
            }
        }
    }

    private void populateFormFromSelectedRow() {
        int row = courseTable.getSelectedRow();
        if (row >= 0) {
            String id = (String) tableModel.getValueAt(row, 0);
            Course c = courseManager.getCourseById(id);
            if (c != null) {
                txtCourseId.setText(c.getCourseId());
                txtCourseName.setText(c.getCourseName());
                spCredits.setValue(c.getCredits());
                cmbDepartment.setSelectedItem(c.getDepartment());
                cmbSemester.setSelectedItem(c.getSemester());
            }
        }
    }

    public void refreshTable() {
        tableModel.setRowCount(0);
        List<Course> courses = courseManager.getAllCourses();
        for (Course c : courses) {
            tableModel.addRow(new Object[]{
                    c.getCourseId(),
                    c.getCourseName(),
                    c.getCredits(),
                    c.getDepartment(),
                    c.getSemester()
            });
        }
    }

    public void clearFields() {
        txtCourseId.setText("");
        txtCourseName.setText("");
        spCredits.setValue(3);
        cmbDepartment.setSelectedIndex(0);
        cmbSemester.setSelectedIndex(0);
        courseTable.clearSelection();
    }
}
