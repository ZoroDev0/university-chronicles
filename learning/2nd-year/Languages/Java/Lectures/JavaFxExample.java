import javafx.application.Application;
import javafx.geometry.Insets;
import javafx.geometry.Pos;
import javafx.scene.Scene;
import javafx.scene.control.Button;
import javafx.scene.control.Label;
import javafx.scene.control.PasswordField;
import javafx.scene.control.TextField;
import javafx.scene.layout.GridPane;
import javafx.scene.text.Text;
import javafx.stage.Stage;

public class JavaFxExample extends Application {

    @Override
    public void start(Stage primaryStage) {
        // 1. Create a Grid layout container for the form elements
        GridPane grid = new GridPane();
        grid.setAlignment(Pos.CENTER); // Centered on screen
        grid.setHgap(10);             // Horizontal gap between columns
        grid.setVgap(10);             // Vertical gap between rows
        grid.setPadding(new Insets(25, 25, 25, 25)); // Margin around the form

        // 2. Add form title
        Text sceneTitle = new Text("Welcome, Please Sign In");
        grid.add(sceneTitle, 0, 0, 2, 1); // column 0, row 0, span 2 cols, 1 row

        // 3. Add Username components
        Label userNameLabel = new Label("Username:");
        grid.add(userNameLabel, 0, 1); // column 0, row 1
        
        TextField userTextField = new TextField();
        grid.add(userTextField, 1, 1);  // column 1, row 1

        // 4. Add Password components
        Label passwordLabel = new Label("Password:");
        grid.add(passwordLabel, 0, 2); // column 0, row 2
        
        PasswordField pwBox = new PasswordField();
        grid.add(pwBox, 1, 2);         // column 1, row 2

        // 5. Add a Submit Button
        Button btn = new Button("Sign In");
        grid.add(btn, 1, 4);           // column 1, row 4

        // 6. Add a Text node to display a success action message
        Text actionTarget = new Text();
        grid.add(actionTarget, 1, 6);

        // 7. Handle button click event
        btn.setOnAction(e -> {
            String username = userTextField.getText();
            if (!username.isEmpty()) {
                actionTarget.setText("Welcome, " + username + "!");
            } else {
                actionTarget.setText("Please enter a username.");
            }
        });

        // 8. Create the Scene and display the window
        Scene scene = new Scene(grid, 350, 275); // Width: 350, Height: 275
        primaryStage.setTitle("JavaFX Form Example");
        primaryStage.setScene(scene);
        primaryStage.show();
    }

    public static void main(String[] args) {
        launch(args);
    }
}
