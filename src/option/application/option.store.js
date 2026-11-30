import {defineStore} from "pinia";
import {ref} from "vue";
import {Option} from "../domain/model/option.entity.js";
import {defaultOptions as rawDefaultOptions} from "../domain/model/default-options.js";
import {OptionApi} from "../infrastructure/option-api.js";
import {OptionAssembler} from "../infrastructure/option.assembler.js";

const optionApi = new OptionApi();

function buildDefaultOptionEntities() {
    return rawDefaultOptions
        .map(option => new Option(option))
        .sort((a, b) => a.order - b.order);
}

const useOptionStore = defineStore('option', () => {
    const options = ref(buildDefaultOptionEntities());
    const errors = ref([]);
    const optionsLoaded = ref(false);

    function fetchOptions() {
        return optionApi.getOptions().then(response => {
            const loaded = OptionAssembler.toEntitiesFromResponse(response);
            if (loaded && loaded.length > 0) {
                options.value = loaded;
            }
            optionsLoaded.value = true;
        }).catch(error => {
            errors.value.push(error);
            options.value = buildDefaultOptionEntities();
            optionsLoaded.value = true;
        });
    }

    function resetOptions() {
        options.value = buildDefaultOptionEntities();
        errors.value = [];
        optionsLoaded.value = false;
    }

    return {
        options,
        errors,
        optionsLoaded,
        fetchOptions,
        resetOptions,
        reset: resetOptions
    };
});

export default useOptionStore;
