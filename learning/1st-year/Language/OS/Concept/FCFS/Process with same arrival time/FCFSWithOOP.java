class Process {
    String name;
    int burstTime;
    int completionTime;
    int turnaroundTime;
    int waitingTime;

    Process(String name, int burstTime) {
        this.name = name;
        this.burstTime = burstTime;
    }
}

class FCFSScheduler {
    private Process[] processes;

    FCFSScheduler(Process[] processes) {
        this.processes = processes;
    }

    public void schedule() {
        int time = 0;

        for (int i = 0; i < processes.length; i++) {
            time += processes[i].burstTime;
            processes[i].completionTime = time;
            processes[i].turnaroundTime = processes[i].completionTime; // AT=0
            processes[i].waitingTime = processes[i].turnaroundTime - processes[i].burstTime;
        }
    }

    public void printResults() {
        System.out.println("Gantt Chart (FCFS):");
        System.out.print("|");
        for (Process p : processes) {
            System.out.print(" " + p.name + " |");
        }
        System.out.println();

        System.out.print(0);
        for (Process p : processes) {
            System.out.print("\t" + p.completionTime);
        }
        System.out.println("\n");

        System.out.println("Process\tBT\tCT\tTAT\tWT");
        double totalTAT = 0, totalWT = 0;
        for (Process p : processes) {
            System.out.println(p.name + "\t" + p.burstTime + "\t" +
                    p.completionTime + "\t" + p.turnaroundTime + "\t" + p.waitingTime);
            totalTAT += p.turnaroundTime;
            totalWT += p.waitingTime;
        }

        System.out.printf("\nAverage TAT = %.2f\n", totalTAT / processes.length);
        System.out.printf("Average WT  = %.2f\n", totalWT / processes.length);
    }
}

public class FCFSWithOOP {
    public static void main(String[] args) {
        Process[] processes = {
            new Process("P1", 10),
            new Process("P2", 5),
            new Process("P3", 8)
        };

        FCFSScheduler scheduler = new FCFSScheduler(processes);
        scheduler.schedule();
        scheduler.printResults();
    }
}
