package conf

import "testing"

func TestFormatDate(t *testing.T) {
	if got := formatDate("unknown"); got != "unknown" {
		t.Fatalf("expected unknown, got %s", got)
	}
	if got := formatDate("2024-01-02"); got == "2024-01-02" {
		t.Fatalf("expected formatted date, got %s", got)
	}
}

func TestPrintInfo(t *testing.T) {
	printInfo("Label", "Value", Green)
}
