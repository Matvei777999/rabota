import os

path = r'C:\Users\uchenik\Desktop\Матвейка\проект пейчарм\uploads'
print('EXISTS:', os.path.exists(path))
print('ISDIR:', os.path.isdir(path))
print('WRITABLE:', os.access(path, os.W_OK))

# Also test if we can actually write
try:
    test_file = os.path.join(path, '.write_test')
    with open(test_file, 'w') as f:
        f.write('test')
    os.remove(test_file)
    print('WRITE_TEST: SUCCESS')
except Exception as e:
    print(f'WRITE_TEST: FAILED - {e}')
