package com.cinemora.ai.rag;

import static org.assertj.core.api.Assertions.assertThat;

import com.cinemora.ai.embedding.LocalHashingEmbeddingService;
import com.cinemora.ai.embedding.VectorMath;
import java.util.List;
import org.junit.jupiter.api.Test;

class TextChunkerTest {

    @Test
    void shortTextStaysInOneChunkWithHeader() {
        List<String> chunks = new TextChunker(200, 40).chunk("Title (2020)", "A short synopsis.");
        assertThat(chunks).containsExactly("Title (2020)\nA short synopsis.");
    }

    @Test
    void longTextIsSplitOnSentencesWithOverlapAndHeaders() {
        String body = "Sentence one is here. ".repeat(30);
        List<String> chunks = new TextChunker(120, 30).chunk("H", body);
        assertThat(chunks).hasSizeGreaterThan(3);
        assertThat(chunks).allSatisfy(c -> {
            assertThat(c).startsWith("H\n");
            assertThat(c.length()).isLessThanOrEqualTo(120 + 2 + 30);
        });
    }

    @Test
    void localEmbeddingIsDeterministicNormalisedAndLexicallySimilar() {
        var model = new LocalHashingEmbeddingService();
        float[] a = model.embed("a revenge story about an assassin");
        float[] b = model.embed("assassins seeking vengeance");
        float[] c = model.embed("a gentle animated musical for children");
        assertThat(model.embed("a revenge story about an assassin")).containsExactly(a);
        assertThat(VectorMath.cosine(a, a)).isCloseTo(1.0, org.assertj.core.data.Offset.offset(1e-6));
        assertThat(VectorMath.cosine(a, b)).isGreaterThan(VectorMath.cosine(a, c));
    }

    @Test
    void vectorsRoundTripThroughBytes() {
        float[] v = {0.25f, -1.5f, 3.0f};
        assertThat(VectorMath.fromBytes(VectorMath.toBytes(v))).containsExactly(v);
    }
}
