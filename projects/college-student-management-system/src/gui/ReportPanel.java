package gui;

import exception.StudentNotFoundException;
import manager.ReportGenerator;
import manager.StudentManager;
import model.Student;

import javax.swing.*;
import javax.swing.border.EmptyBorder;
import javax.swing.border.TitledBorder;
import java.awt.*;
import java.awt.datatransfer.StringSelection;
import java.util.List;

/**
 * Report Generation & Academic Auditing Panel.
 * Demonstrates:
 * - Complex string aggregation and formatting (String.format, StringBuilder)
 * - Academic report generation without third-party dependencies
 * - System Clipboard interaction
 */
public class ReportPanel extends JPanel {

    private final ReportGenerator reportGenerator;
    private final StudentManager studentManager;

    private JComboBox<String> cmbReportType;
    private JComboBox<String> cmbStudentSelector;
    private JLabel lblStudentPrompt;
    private JTextArea txtReportOutput;

    public ReportPanel(ReportGenerator reportGenerator, StudentManager studentManager) {
        this.reportGenerator = reportGenerator;
        this.studentManager = studentManager;

        setLayout(new BorderLayout(10, 10));
        setBorder(new EmptyBorder(10, 10, 10, 10));
        setBackground(new Color(245, 247, 250));

        initComponents();
        refreshStudentDropdown();
    }

    private void initComponents() {
        // TOP: Header
        JPanel topPanel = new JPanel(new BorderLayout());
        topPanel.setBackground(new Color(30, 41, 59)); // Slate Navy
        topPanel.setBorder(new EmptyBorder(10, 15, 10, 15));

        JLabel titleLbl = new JLabel("Official Report Generator & Academic Transcripts");
        titleLbl.setFont(new Font("SansSerif", Font.BOLD, 16));
        titleLbl.setForeground(Color.WHITE);
        topPanel.add(titleLbl, BorderLayout.WEST);

        add(topPanel, BorderLayout.NORTH);

        // Control Bar
        JPanel controlBar = new JPanel(new FlowLayout(FlowLayout.LEFT, 15, 8));
        controlBar.setBackground(Color.WHITE);
        controlBar.setBorder(BorderFactory.createLineBorder(new Color(203, 213, 225)));

        controlBar.add(new JLabel("Select Report Type:"));
        cmbReportType = new JComboBox<>(new String[]{
                "Individual Student Dossier",
                "Department Summary Report",
                "Master Academic Report"
        });
        cmbReportType.addActionListener(e -> handleReportTypeChange());
        controlBar.add(cmbReportType);

        lblStudentPrompt = new JLabel("Select Student:");
        cmbStudentSelector = new JComboBox<>();
        cmbStudentSelector.setPreferredSize(new Dimension(200, 26));
        controlBar.add(lblStudentPrompt);
        controlBar.add(cmbStudentSelector);

        JButton btnGenerate = new JButton("Generate Report");
        btnGenerate.setBackground(new Color(30, 41, 59));
        btnGenerate.setForeground(Color.BLACK);
        btnGenerate.setFont(new Font("SansSerif", Font.BOLD, 12));
        btnGenerate.addActionListener(e -> generateSelectedReport());
        controlBar.add(btnGenerate);

        JButton btnCopy = new JButton("Copy to Clipboard");
        btnCopy.addActionListener(e -> copyToClipboard());
        controlBar.add(btnCopy);

        JButton btnClear = new JButton("Clear");
        btnClear.addActionListener(e -> txtReportOutput.setText(""));
        controlBar.add(btnClear);

        add(controlBar, BorderLayout.BEFORE_FIRST_LINE);

        // Center: Formatted Monospaced Report Output Area
        JPanel outputContainer = new JPanel(new BorderLayout());
        outputContainer.setBackground(Color.WHITE);
        outputContainer.setBorder(BorderFactory.createTitledBorder(
                BorderFactory.createLineBorder(new Color(203, 213, 225)),
                "Generated Report Preview",
                TitledBorder.LEFT,
                TitledBorder.TOP,
                new Font("SansSerif", Font.BOLD, 13),
                new Color(30, 41, 59)
        ));

        txtReportOutput = new JTextArea();
        txtReportOutput.setEditable(false);
        txtReportOutput.setFont(new Font("Monospaced", Font.PLAIN, 12));
        txtReportOutput.setBackground(new Color(250, 250, 250));
        txtReportOutput.setBorder(new EmptyBorder(10, 10, 10, 10));

        outputContainer.add(new JScrollPane(txtReportOutput), BorderLayout.CENTER);
        add(outputContainer, BorderLayout.CENTER);
    }

    private void handleReportTypeChange() {
        boolean isStudentReport = cmbReportType.getSelectedIndex() == 0;
        lblStudentPrompt.setVisible(isStudentReport);
        cmbStudentSelector.setVisible(isStudentReport);
    }

    public void refreshStudentDropdown() {
        cmbStudentSelector.removeAllItems();
        List<Student> students = studentManager.getAllStudents();
        for (Student s : students) {
            cmbStudentSelector.addItem(s.getStudentId() + " - " + s.getName());
        }
    }

    private void generateSelectedReport() {
        int index = cmbReportType.getSelectedIndex();
        try {
            if (index == 0) {
                // Student Dossier
                String selectedItem = (String) cmbStudentSelector.getSelectedItem();
                if (selectedItem == null || selectedItem.isEmpty()) {
                    JOptionPane.showMessageDialog(this, "No student selected.", "Warning", JOptionPane.WARNING_MESSAGE);
                    return;
                }
                String studentId = selectedItem.split(" - ")[0].trim();
                String report = reportGenerator.generateStudentReport(studentId);
                txtReportOutput.setText(report);
                txtReportOutput.setCaretPosition(0);

            } else if (index == 1) {
                // Department Report
                String report = reportGenerator.generateDepartmentReport();
                txtReportOutput.setText(report);
                txtReportOutput.setCaretPosition(0);

            } else {
                // Master Academic Report
                String report = reportGenerator.generateAcademicReport();
                txtReportOutput.setText(report);
                txtReportOutput.setCaretPosition(0);
            }
        } catch (StudentNotFoundException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage(), "Error", JOptionPane.ERROR_MESSAGE);
        }
    }

    private void copyToClipboard() {
        String text = txtReportOutput.getText();
        if (text == null || text.trim().isEmpty()) {
            JOptionPane.showMessageDialog(this, "Report area is empty.", "Notice", JOptionPane.INFORMATION_MESSAGE);
            return;
        }
        Toolkit.getDefaultToolkit().getSystemClipboard().setContents(new StringSelection(text), null);
        JOptionPane.showMessageDialog(this, "Report copied to system clipboard!", "Copied", JOptionPane.INFORMATION_MESSAGE);
    }
}
