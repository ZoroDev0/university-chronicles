-- ============================================================================
-- Fraud-Ring Connectivity Investigation Platform
-- Flyway Migration V2: Active Experiment Dataset Immutability Guard Triggers
--
-- Guarantees at the PostgreSQL layer that datasets, graph_nodes, and graph_edges
-- CANNOT be mutated or deleted while an experiment targeting that dataset is
-- QUEUED or RUNNING (datasets.active_experiment_count > 0).
-- ============================================================================

CREATE OR REPLACE FUNCTION fn_sync_active_experiment_count()
RETURNS TRIGGER AS $$
DECLARE
    old_active BOOLEAN := FALSE;
    new_active BOOLEAN := FALSE;
BEGIN
    IF TG_OP = 'INSERT' THEN
        new_active := NEW.status IN ('QUEUED', 'RUNNING');
        IF new_active THEN
            UPDATE datasets
               SET active_experiment_count = active_experiment_count + 1,
                   updated_at = NOW()
             WHERE id = NEW.dataset_id;
        END IF;
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        old_active := OLD.status IN ('QUEUED', 'RUNNING');
        new_active := NEW.status IN ('QUEUED', 'RUNNING');
        IF old_active AND NOT new_active THEN
            UPDATE datasets
               SET active_experiment_count = GREATEST(0, active_experiment_count - 1),
                   updated_at = NOW()
             WHERE id = OLD.dataset_id;
        ELSIF NOT old_active AND new_active THEN
            UPDATE datasets
               SET active_experiment_count = active_experiment_count + 1,
                   updated_at = NOW()
             WHERE id = NEW.dataset_id;
        END IF;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        old_active := OLD.status IN ('QUEUED', 'RUNNING');
        IF old_active THEN
            UPDATE datasets
               SET active_experiment_count = GREATEST(0, active_experiment_count - 1),
                   updated_at = NOW()
             WHERE id = OLD.dataset_id;
        END IF;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_experiments_sync_active_count
AFTER INSERT OR UPDATE OF status OR DELETE ON experiments
FOR EACH ROW
EXECUTE FUNCTION fn_sync_active_experiment_count();

-- Prevent deleting or mutating dataset structural/metadata fields while locked by an active experiment.
-- Allows ONLY updates to active_experiment_count and updated_at (performed by the lock trigger).
CREATE OR REPLACE FUNCTION fn_prevent_dataset_mutation_during_experiment()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        IF OLD.active_experiment_count > 0 THEN
            RAISE EXCEPTION 'Dataset % cannot be deleted while % active experiment(s) are running or queued.',
                OLD.id, OLD.active_experiment_count
                USING ERRCODE = 'check_violation';
        END IF;
        RETURN OLD;
    ELSIF TG_OP = 'UPDATE' THEN
        IF OLD.active_experiment_count > 0 THEN
            IF NEW.name IS DISTINCT FROM OLD.name
               OR NEW.slug IS DISTINCT FROM OLD.slug
               OR NEW.origin_category IS DISTINCT FROM OLD.origin_category
               OR NEW.graph_profile IS DISTINCT FROM OLD.graph_profile
               OR NEW.directionality IS DISTINCT FROM OLD.directionality
               OR NEW.status IS DISTINCT FROM OLD.status
               OR NEW.schema_version IS DISTINCT FROM OLD.schema_version
               OR NEW.node_count IS DISTINCT FROM OLD.node_count
               OR NEW.edge_count IS DISTINCT FROM OLD.edge_count
               OR NEW.transformation_description IS DISTINCT FROM OLD.transformation_description
            THEN
                RAISE EXCEPTION 'Dataset % cannot be mutated while % active experiment(s) are running or queued.',
                    OLD.id, OLD.active_experiment_count
                    USING ERRCODE = 'check_violation';
            END IF;
        END IF;
        RETURN NEW;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_datasets_immutability_guard
BEFORE UPDATE OR DELETE ON datasets
FOR EACH ROW
EXECUTE FUNCTION fn_prevent_dataset_mutation_during_experiment();

-- Prevent inserting, updating, or deleting graph_nodes or graph_edges while an active experiment exists.
CREATE OR REPLACE FUNCTION fn_prevent_graph_mutation_during_experiment()
RETURNS TRIGGER AS $$
DECLARE
    target_dataset UUID;
    active_cnt     INTEGER;
BEGIN
    target_dataset := COALESCE(NEW.dataset_id, OLD.dataset_id);
    SELECT active_experiment_count INTO active_cnt FROM datasets WHERE id = target_dataset;
    IF active_cnt IS NOT NULL AND active_cnt > 0 THEN
        RAISE EXCEPTION 'Graph records for dataset % cannot be modified while % active experiment(s) are running or queued.',
            target_dataset, active_cnt
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_graph_nodes_immutability_guard
BEFORE INSERT OR UPDATE OR DELETE ON graph_nodes
FOR EACH ROW
EXECUTE FUNCTION fn_prevent_graph_mutation_during_experiment();

CREATE TRIGGER trg_graph_edges_immutability_guard
BEFORE INSERT OR UPDATE OR DELETE ON graph_edges
FOR EACH ROW
EXECUTE FUNCTION fn_prevent_graph_mutation_during_experiment();
