import secrets
import string
from SecurityDecorators import security_warning

class PasswordGenerator:
    def __init__(self,length=12,use_upper=True,use_lower=True,use_digits=True,use_symbols=True
    ):
        self.length = length if length else 12
        self.use_upper = use_upper
        self.use_lower = use_lower
        self.use_digits = use_digits
        self.use_symbols = use_symbols

        self._validate_options()
        self.char_pool = self._build_char_pool()

    def _validate_options(self):
        if not isinstance(self.length, int) or self.length < 8:
            print("Invalid or short length. Using minimum length 8.")
            self.length = 8

        if not any([self.use_upper, self.use_lower, self.use_digits, self.use_symbols]):
            raise ValueError("At least one character type must be selected.")

    def _build_char_pool(self):
        pool = ""
        if self.use_upper:
            pool += string.ascii_uppercase
        if self.use_lower:
            pool += string.ascii_lowercase
        if self.use_digits:
            pool += string.digits
        if self.use_symbols:
            pool += string.punctuation
        return pool

    def _selected_groups(self):
        groups = []
        if self.use_upper:
            groups.append(string.ascii_uppercase)
        if self.use_lower:
            groups.append(string.ascii_lowercase)
        if self.use_digits:
            groups.append(string.digits)
        if self.use_symbols:
            # '_' counts as a word character for the validator, so leave it out here
            groups.append(string.punctuation.replace("_", ""))
        return groups

    @security_warning("Password Generation")
    def generate(self):
        # One character from every selected group first, so the password always
        # passes the validator's checks, then fill up and shuffle securely.
        chars = [secrets.choice(group) for group in self._selected_groups()]
        chars += [secrets.choice(self.char_pool) for _ in range(self.length - len(chars))]
        secrets.SystemRandom().shuffle(chars)
        return ''.join(chars)
