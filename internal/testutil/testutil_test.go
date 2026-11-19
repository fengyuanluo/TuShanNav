package testutil

import "testing"

func TestSetupTestDB(t *testing.T) {
	cleanup := SetupTestDB(t)
	cleanup()
}
