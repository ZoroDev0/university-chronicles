import java.util.Scanner;

class Process {
    int id, at, bt, ct, tat, wt;

    Process(int id, int at, int bt) {
        this.id = id;
        this.at = at;
        this.bt = bt;
    }
}

class FCFSScheduler {
    private Process[] processes;

    FCFSScheduler(Process[] processes) {
        this.processes = processes;
    }

    public void schedule() {
        // Sort by Arrival Time
        for (int i = 0; i < processes.length - 1; i++) {
            for (int j = i + 1; j < processes.length; j++) {
                if (processes[i].at > processes[j].at) {
                    Process temp = processes[i];
                    processes[i] = processes[j];
                    processes[j] = temp;
                }
            }
        }

        int time = 0;
        for (Process p : processes) {
            if (time < p.at) time = p.at; // Idle CPU
            time += p.bt;
            p.ct = time;
            p.tat = p.ct - p.at;
            p.wt = p.tat - p.bt;
        }
    }

    public void printResults() {
        System.out.println("\nGantt Chart:");
        System.out.print("|");
        for (Process p : processes) {
            System.out.print(" P" + p.id + " |");
        }
        System.out.println();
        System.out.print(processes[0].at);
        for (Process p : processes) {
            System.out.print("\t" + p.ct);
        }
        System.out.println("\n");

        double totalTAT = 0, totalWT = 0;
        System.out.println("Process\tAT\tBT\tCT\tTAT\tWT");
        for (Process p : processes) {
            System.out.println("P" + p.id + "\t" + p.at + "\t" + p.bt + "\t" +
                    p.ct + "\t" + p.tat + "\t" + p.wt);
            totalTAT += p.tat;
            totalWT += p.wt;
        }

        System.out.printf("\nAverage TAT = %.2f\n", totalTAT / processes.length);
        System.out.printf("Average WT  = %.2f\n", totalWT / processes.length);
    }
}

public class FCFSWithOOP{
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        System.out.print("Enter number of processes: ");
        int n = sc.nextInt();

        Process[] processes = new Process[n];
        for (int i = 0; i < n; i++) {
            System.out.print("Enter Arrival Time and Burst Time for P" + (i + 1) + ": ");
            int at = sc.nextInt();
            int bt = sc.nextInt();
            processes[i] = new Process(i + 1, at, bt);
        }

        FCFSScheduler scheduler = new FCFSScheduler(processes);
        scheduler.schedule();
        scheduler.printResults();
        sc.close(); 
    }
}
