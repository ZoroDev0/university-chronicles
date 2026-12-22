package model;

import java.util.Objects;

/**
 * Represents an Academic Department in the College.
 * Demonstrates: Encapsulation, static constants, object equality.
 */
public class Department {

    private String code;
    private String name;

    // Standard pre-defined departments for dropdowns and validation
    public static final String[] DEPARTMENT_NAMES = {
            "Computer Science & Engineering",
            "Information Technology",
            "Electronics & Communication",
            "Mechanical Engineering",
            "Civil Engineering",
            "Electrical Engineering"
    };

    public Department() {
    }

    public Department(String code, String name) {
        this.code = code;
        this.name = name;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    @Override
    public String toString() {
        return name;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Department that)) return false;
        return Objects.equals(name, that.name);
    }

    @Override
    public int hashCode() {
        return Objects.hash(name);
    }
}
