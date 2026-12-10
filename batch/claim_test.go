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
// leaf's proof as concatenated hex. gno/r/wrapped's tests verify the same values with Gno's
// crypto/merkle, so a change on either side that breaks signing fails a test.
var claimVectors = struct {
	root   string
	leaves []string
	proofs []string
}{
	root: "87865ae975d4e37168c100e7605e67772ccabc3385e835b0c483a9e8b1bcbbf6",
	leaves: []string{
		"s1|g1v3shve2lta047h6lta047h6lta047h6lel7d9l|day-one-explorer|citizen,early",
		"s1|g1v4mx2h6lta047h6lta047h6lta047h6lslgc76|first-steps|",
		"s1|g1v9kxjcm9ta047h6lta047h6lta047h6lzd40gh|realm-hopper|century,flawless,streak",
		"s1|g1vdshymmvta047h6lta047h6lta047h6l2asz94|defi-pilot|token-gardener",
		"s1|g1vfhkyh6lta047h6lta047h6lta047h6l03vdhu|builder|pioneer",
	},
	proofs: []string{
		"e42cb7937a990cb67d7103c3fa1bd04babfc2df2cf0a48376a66754628ac5affbbc5d4aa6c4a857a13f2aba7a229da5595f327e1c297ec678ce97776ab58ec1837881e605d459714b38b00e5fd1a9fed1b22fbbd38933a7979b92844681e9d56",
		"4ce9c661beefbe1e9777b78154fbf6cf0b683eb32684de737a596ff91d5d9bccbbc5d4aa6c4a857a13f2aba7a229da5595f327e1c297ec678ce97776ab58ec1837881e605d459714b38b00e5fd1a9fed1b22fbbd38933a7979b92844681e9d56",
		"5437eb4ccc88963d40a042526c9ed7b85140303fa79e52338f5052d6661b6ae35fb5840b00a7112624fc3cf5cc23378dd73feb427565b12aaa39299c2c140b9b37881e605d459714b38b00e5fd1a9fed1b22fbbd38933a7979b92844681e9d56",
		"67111d921ce87c56874f5fa93987bc19cb5c728974c6ed280a930029f314d4f85fb5840b00a7112624fc3cf5cc23378dd73feb427565b12aaa39299c2c140b9b37881e605d459714b38b00e5fd1a9fed1b22fbbd38933a7979b92844681e9d56",
		"490c56a8e2b5a14d7e404304454f2b76a481552531f0af6545810c733fae1981",
	},
}

func TestClaimVectors(t *testing.T) {
	leaves := [][]byte{
		claimLeaf("s1", "g1v3shve2lta047h6lta047h6lta047h6lel7d9l", "day-one-explorer", []string{"early", "citizen"}),
		claimLeaf("s1", "g1v4mx2h6lta047h6lta047h6lta047h6lslgc76", "first-steps", nil),
		claimLeaf("s1", "g1v9kxjcm9ta047h6lta047h6lta047h6lzd40gh", "realm-hopper", []string{"streak", "century", "flawless"}),
		claimLeaf("s1", "g1vdshymmvta047h6lta047h6lta047h6l2asz94", "defi-pilot", []string{"token-gardener"}),
		claimLeaf("s1", "g1vfhkyh6lta047h6lta047h6lta047h6l03vdhu", "builder", []string{"pioneer"}),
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
		"v9.json":   `{"g1v9kxjcm9ta047h6lta047h6lta047h6lzd40gh":{"dataAsOf":"2026-12-09","persona":{"id":"realm-hopper"},"achievements":[{"id":"streak"},{"id":"century"}]}}`,
		"vf.json":   `{"g1vfhkyh6lta047h6lta047h6lta047h6l03vdhu":{"dataAsOf":"2026-12-10","persona":{"id":"builder"},"achievements":[]}}`,
		"v3.json":   `{"g1v3shve2lta047h6lta047h6lta047h6lel7d9l":{"dataAsOf":"2026-12-10","persona":{"id":"first-steps"},"achievements":[{"id":"early"}]}}`,
		"meta.json": `{"dataAsOf":"2026-12-10"}`,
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
		Total    int
	}
	readJSON(t, filepath.Join(out, "claim", "root.json"), &meta)
	if meta.Total != 3 || meta.DataAsOf != "2026-12-10" {
		t.Fatalf("root.json = %+v", meta)
	}
	root, _ := hex.DecodeString(meta.Root)
	var hopper map[string]claimEntry
	readJSON(t, filepath.Join(out, "claim", "v9.json"), &hopper)
	e := hopper["g1v9kxjcm9ta047h6lta047h6lta047h6lzd40gh"]
	if e.Persona != "realm-hopper" || e.Achievements != "century,streak" || e.Index != 1 || e.Total != 3 || e.Root != meta.Root {
		t.Fatalf("entry = %+v", e)
	}
	proof, _ := hex.DecodeString(e.Proof)
	var aunts [][]byte
	for i := 0; i < len(proof); i += 32 {
		aunts = append(aunts, proof[i:i+32])
	}
	leaf := e.Season + "|g1v9kxjcm9ta047h6lta047h6lta047h6lzd40gh|" + e.Persona + "|" + e.Achievements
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
