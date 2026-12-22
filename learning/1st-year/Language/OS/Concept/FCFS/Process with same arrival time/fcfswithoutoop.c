#include <stdio.h>

int main(void) {
    // Given inputs (all AT = 0)
    const char *proc[] = {"P1", "P2", "P3"};
    int n = 3;
    int bt[] = {10, 5, 8};  // Burst times for P1, P2, P3

    int ct[3], tat[3], wt[3];

    // FCFS: completion times are cumulative sums of burst times (since AT=0 and fixed order)
    int time = 0;
    for (int i = 0; i < n; i++) {
        time += bt[i];
        ct[i] = time;
    }

    // TAT = CT - AT (AT=0) => TAT = CT
    // WT = TAT - BT
    double sum_tat = 0.0, sum_wt = 0.0;
    for (int i = 0; i < n; i++) {
        tat[i] = ct[i];          // since AT = 0
        wt[i]  = tat[i] - bt[i];
        sum_tat += tat[i];
        sum_wt  += wt[i];
    }

    // Output
    printf("Gantt Chart (FCFS):\n");
    printf("|");
    int cursor = 0;
    for (int i = 0; i < n; i++) {
        printf(" %s |", proc[i]);
    }
    printf("\n");
    printf("%-2d", 0);
    for (int i = 0; i < n; i++) {
        printf("%7d", ct[i]);
    }
    printf("\n\n");

    printf("Process\tBT\tCT\tTAT\tWT\n");
    for (int i = 0; i < n; i++) {
        printf("%s\t%d\t%d\t%d\t%d\n", proc[i], bt[i], ct[i], tat[i], wt[i]);
    }

    printf("\nAverage TAT = %.2f\n", sum_tat / n);
    printf("Average WT  = %.2f\n", sum_wt / n);

    return 0;
}
