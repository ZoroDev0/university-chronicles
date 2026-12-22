package model;

import util.DateUtil;

/**
 * Represents a discrete historical activity/event in a student's academic lifecycle.
 * Demonstrates: Encapsulation, immutability concepts, timestamping.
 * Stored inside: LinkedList<StudentActivity> (ideal for sequential insertion & history tracking).
 */
public class StudentActivity {

    private String activityType;
    private String description;
    private String dateTime;

    public StudentActivity() {
        this.dateTime = DateUtil.now();
    }

    public StudentActivity(String activityType, String description) {
        this.activityType = activityType;
        this.description = description;
        this.dateTime = DateUtil.now();
    }

    public StudentActivity(String activityType, String description, String dateTime) {
        this.activityType = activityType;
        this.description = description;
        this.dateTime = dateTime;
    }

    public String getActivityType() {
        return activityType;
    }

    public void setActivityType(String activityType) {
        this.activityType = activityType;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getDateTime() {
        return dateTime;
    }

    public void setDateTime(String dateTime) {
        this.dateTime = dateTime;
    }

    @Override
    public String toString() {
        return "[" + dateTime + "] " + activityType + " - " + description;
    }
}
