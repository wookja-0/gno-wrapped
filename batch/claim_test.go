package main

import (
	"bytes"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"testing"
)

// claimVectors: five leaves (sorted by address, as the batch orders them), their root and each
// leaf's proof as concatenated hex. gno/r/wrapped/v3's tests verify the same values with Gno's
// crypto/merkle, so a change on either side that breaks signing fails a test.
var claimVectors = struct {
	root   string
	leaves []string
	proofs []string
}{
	root: "038b0b347087265571035b2808730be0563e1e1ff92de56d0d67a6b1bb06918e",
	leaves: []string{
		"s1|g1v3shve2lta047h6lta047h6lta047h6lel7d9l|day-one-explorer|citizen,early|1284,34,22,6",
		"s1|g1v4mx2h6lta047h6lta047h6lta047h6lslgc76|first-steps||3,1,80,0",
		"s1|g1v9kxjcm9ta047h6lta047h6lta047h6lzd40gh|realm-hopper|century,flawless,streak|77,12,9,100",
		"s1|g1vdshymmvta047h6lta047h6lta047h6l2asz94|defi-pilot|token-gardener|526,20,15,1",
		"s1|g1vfhkyh6lta047h6lta047h6lta047h6l03vdhu|builder|pioneer|41,9,30,12",
	},
	proofs: []string{
		"7fd8328f0e380e911293867c238c1720a90e1c5a8561451d900d8a8844448c07ea8c4c45f718f7ee04a9467ed47dbadb220826bb2cb04fad58cbc622b23f99f6713e7f87e8a35e62332c6a57ec126c51a6759d690d654a1be88530c9b4e61e49",
		"b7e8c7dc1cdfb7c1b677c8bae461da9613c59d7d9992329d3a0488003dcda101ea8c4c45f718f7ee04a9467ed47dbadb220826bb2cb04fad58cbc622b23f99f6713e7f87e8a35e62332c6a57ec126c51a6759d690d654a1be88530c9b4e61e49",
		"55baf9b40cee0596bca4e973e350e1447fd5ee10c951bce74f8b9effd081f4d5e6a42f4e7fd303135562b90a0519cc3f83a8ab44d585587ccf519e1c0f9f786b713e7f87e8a35e62332c6a57ec126c51a6759d690d654a1be88530c9b4e61e49",
		"d65771b618928856f82f9ce4b6cd59d815153db08565e97d5aaa23ed31af5313e6a42f4e7fd303135562b90a0519cc3f83a8ab44d585587ccf519e1c0f9f786b713e7f87e8a35e62332c6a57ec126c51a6759d690d654a1be88530c9b4e61e49",
		"874cc1e562d45b0a09df112e7969a736b5029d456d9fd8f3bb1071322617d25a",
	},
}

func TestClaimVectors(t *testing.T) {
	leaves := [][]byte{
		claimLeaf("s1", "g1v3shve2lta047h6lta047h6lta047h6lel7d9l", "day-one-explorer", []string{"early", "citizen"}, "1284,34,22,6"),
		claimLeaf("s1", "g1v4mx2h6lta047h6lta047h6lta047h6lslgc76", "first-steps", nil, "3,1,80,0"),
		claimLeaf("s1", "g1v9kxjcm9ta047h6lta047h6lta047h6lzd40gh", "realm-hopper", []string{"streak", "century", "flawless"}, "77,12,9,100"),
		claimLeaf("s1", "g1vdshymmvta047h6lta047h6lta047h6l2asz94", "defi-pilot", []string{"token-gardener"}, "526,20,15,1"),
		claimLeaf("s1", "g1vfhkyh6lta047h6lta047h6lta047h6l03vdhu", "builder", []string{"pioneer"}, "41,9,30,12"),
	}
	for i, l := range leaves {
		if string(l) != claimVectors.leaves[i] {
			t.Errorf("leaf %d = %q, want %q", i, l, claimVectors.leaves[i])
		}
	}
	root, proofs := merkleTree(leaves)
	if got := hex.EncodeToString(root); got != claimVectors.root {
		t.Errorf("root = %s, want %s", got, claimVectors.root)
	}
	for i, p := range proofs {
		if got := hex.EncodeToString(bytes.Join(p, nil)); got != claimVectors.proofs[i] {
			t.Errorf("proof %d = %s, want %s", i, got, claimVectors.proofs[i])
		}
	}
}

// TestMerkleProofs checks every proof of trees of 1–33 leaves against a port of Tendermint's
// computeHashFromAunts, the check crypto/merkle runs.
func TestMerkleProofs(t *testing.T) {
	for n := 1; n <= 33; n++ {
		leaves := make([][]byte, n)
		for i := range leaves {
			leaves[i] = []byte(fmt.Sprintf("leaf %d", i))
		}
		root, proofs := merkleTree(leaves)
		for i := range leaves {
			got := rootFromAunts(i, n, hashLeaf(leaves[i]), proofs[i])
			if !bytes.Equal(got, root) {
				t.Fatalf("n=%d: proof %d leads to %x, want %x", n, i, got, root)
			}
		}
	}
}

// TestClaimSnapshot: `wrapped claim` over built shards writes a proof per address that leads to root.json.
func TestClaimSnapshot(t *testing.T) {
	dir := t.TempDir()
	c := config{DataDir: dir}
	out := filepath.Join(dir, "out", season.ID)
	if err := os.MkdirAll(out, 0o755); err != nil {
		t.Fatal(err)
	}
	shards := map[string]string{
		"v9.json":       `{"g1v9kxjcm9ta047h6lta047h6lta047h6lzd40gh":{"dataAsOf":"2026-12-09","txCount":77,"calendar":{"activeDays":12},"firstTx":{"mainnetDay":9},"personaRank":{"rank":2,"of":9},"persona":{"id":"realm-hopper"},"achievements":[{"id":"streak"},{"id":"century"}]}}`,
		"vf.json":       `{"g1vfhkyh6lta047h6lta047h6lta047h6l03vdhu":{"dataAsOf":"2026-12-10","persona":{"id":"builder"},"achievements":[]}}`,
		"v3.json":       `{"g1v3shve2lta047h6lta047h6lta047h6lel7d9l":{"dataAsOf":"2026-12-10","persona":{"id":"first-steps"},"achievements":[{"id":"early"}]}}`,
		"meta.json":     `{"dataAsOf":"2026-12-10","fetchedToHeight":2178968}`,
		"personas.json": `{"addresses":3,"personas":[{"id":"builder","count":1},{"id":"validator","count":0}],"achievements":{"early":1,"streak":2}}`,
	}
	for name, body := range shards {
		if err := os.WriteFile(filepath.Join(out, name), []byte(body), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	if err := claim(c); err != nil {
		t.Fatal(err)
	}

	var meta struct {
		Root     string
		DataAsOf string
		Block    int
		Shares   string
		Total    int
	}
	readJSON(t, filepath.Join(out, "claim", "root.json"), &meta)
	if meta.Total != 3 || meta.DataAsOf != "2026-12-10" || meta.Block != 2178968 || meta.Shares != "builder=3333,early=3333,streak=6667,validator=0" {
		t.Fatalf("root.json = %+v", meta)
	}
	root, _ := hex.DecodeString(meta.Root)
	var hopper map[string]claimEntry
	readJSON(t, filepath.Join(out, "claim", "v9.json"), &hopper)
	e := hopper["g1v9kxjcm9ta047h6lta047h6lta047h6lzd40gh"]
	if e.Persona != "realm-hopper" || e.Achievements != "century,streak" || e.Stats != "77,12,9,23" || e.Index != 1 || e.Total != 3 || e.Root != meta.Root {
		t.Fatalf("entry = %+v", e)
	}
	proof, _ := hex.DecodeString(e.Proof)
	var aunts [][]byte
	for i := 0; i < len(proof); i += 32 {
		aunts = append(aunts, proof[i:i+32])
	}
	leaf := e.Season + "|g1v9kxjcm9ta047h6lta047h6lta047h6lzd40gh|" + e.Persona + "|" + e.Achievements + "|" + e.Stats
	if got := rootFromAunts(e.Index, e.Total, hashLeaf([]byte(leaf)), aunts); !bytes.Equal(got, root) {
		t.Fatalf("proof leads to %x, want %x", got, root)
	}
}

func readJSON(t *testing.T, path string, v any) {
	t.Helper()
	b, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	if err := json.Unmarshal(b, v); err != nil {
		t.Fatal(err)
	}
}

func rootFromAunts(index, total int, leaf []byte, aunts [][]byte) []byte {
	if total == 1 {
		if len(aunts) != 0 {
			return nil
		}
		return leaf
	}
	if len(aunts) == 0 {
		return nil
	}
	k, last, rest := splitPoint(total), aunts[len(aunts)-1], aunts[:len(aunts)-1]
	if index < k {
		return hashInner(rootFromAunts(index, k, leaf, rest), last)
	}
	return hashInner(last, rootFromAunts(index-k, total-k, leaf, rest))
}
